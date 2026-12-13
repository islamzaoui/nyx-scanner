package dev.islamzaoui.nyxscanner.ui

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Matrix
import android.graphics.RectF
import android.util.Log
import android.util.Size
import android.view.View
import android.widget.FrameLayout
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.core.UseCaseGroup
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.core.resolutionselector.ResolutionStrategy
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import dev.islamzaoui.nyxscanner.Host
import dev.islamzaoui.nyxscanner.Language
import dev.islamzaoui.nyxscanner.R
import dev.islamzaoui.nyxscanner.scan.Images
import dev.islamzaoui.nyxscanner.scan.Page
import dev.islamzaoui.nyxscanner.scan.Quad
import dev.islamzaoui.nyxscanner.scan.QuadDetector
import dev.islamzaoui.nyxscanner.scan.Store
import org.opencv.android.Utils
import org.opencv.core.CvType
import org.opencv.core.Mat
import org.opencv.core.Rect
import org.opencv.imgproc.Imgproc
import java.util.concurrent.Executors

/** Camera preview with the detected document outlined. Frames stay on this side. */
@SuppressLint("ViewConstructor")
class CameraView(context: Context) : FrameLayout(context) {
    var onDetect: (Boolean) -> Unit = {}
    var onError: (String) -> Unit = {}

    /** "off", "auto" (flash only in the dark), "on" (flash on capture) or "torch" (light stays on). */
    var flashMode = "off"
        set(value) {
            field = value
            camera?.cameraControl?.enableTorch(value == "torch")
            capture?.flashMode = captureFlashMode(value)
        }

    private val preview = PreviewView(context).apply {
        // A TextureView composites correctly inside the Lynx view tree.
        implementationMode = PreviewView.ImplementationMode.COMPATIBLE
        scaleType = PreviewView.ScaleType.FILL_CENTER
    }
    private val overlay = Overlay(context)
    private var camera: Camera? = null
    private var provider: ProcessCameraProvider? = null
    private var capture: ImageCapture? = null
    private var analyzer = Executors.newSingleThreadExecutor()

    @Volatile private var lastQuad: FloatArray? = null
    private var misses = 0
    private var pending: FloatArray? = null
    private var pendingFrames = 0

    init {
        addView(preview, LayoutParams(-1, -1))
        addView(overlay, LayoutParams(-1, -1))
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        if (analyzer.isShutdown) analyzer = Executors.newSingleThreadExecutor()
        Host.withPermission(Manifest.permission.CAMERA) { granted ->
            if (granted) start() else onError(
                Language.text(context, R.string.camera_permission_denied)
            )
        }
    }

    override fun onDetachedFromWindow() {
        provider?.unbindAll()
        provider = null
        camera = null
        capture = null
        analyzer.shutdown()
        super.onDetachedFromWindow()
    }

    // Lynx positions native views itself and ignores layout requests from their children.
    override fun requestLayout() {
        super.requestLayout()
        post {
            if (width > 0 && height > 0) {
                measure(
                    MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY),
                    MeasureSpec.makeMeasureSpec(height, MeasureSpec.EXACTLY)
                )
                layout(left, top, right, bottom)
            }
        }
    }

    private fun start() {
        val future = ProcessCameraProvider.getInstance(context)
        future.addListener({
            runCatching { bind(future.get()) }.onFailure {
                Log.e("NyxScanner", "Camera failed to start", it)
                onError(Language.text(context, R.string.camera_unavailable))
            }
        }, ContextCompat.getMainExecutor(context))
    }

    private fun bind(provider: ProcessCameraProvider) {
        if (!isAttachedToWindow) return
        // The view port exists once the preview has a size.
        val viewPort = preview.viewPort ?: run {
            postDelayed({ if (isAttachedToWindow) bind(provider) }, 16)
            return
        }
        val owner = Host.activity ?: return

        val surface = Preview.Builder().build()
        surface.surfaceProvider = preview.surfaceProvider

        val still = ImageCapture.Builder()
            .setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY)
            .setFlashMode(captureFlashMode(flashMode))
            .setResolutionSelector(resolution(Size(3264, 2448)))
            .build()
        val analysis = ImageAnalysis.Builder()
            .setResolutionSelector(resolution(Size(640, 480)))
            .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
            .build()
        analysis.setAnalyzer(analyzer, ::analyze)

        // Sharing the view port makes all three see exactly what is on screen.
        val group = UseCaseGroup.Builder()
            .setViewPort(viewPort)
            .addUseCase(surface)
            .addUseCase(still)
            .addUseCase(analysis)
            .build()
        provider.unbindAll()
        camera = provider.bindToLifecycle(owner, CameraSelector.DEFAULT_BACK_CAMERA, group)
        camera?.cameraControl?.enableTorch(flashMode == "torch")
        this.provider = provider
        capture = still
    }

    /**
     * Torch mode needs no still flash: the light is already on while metering.
     * "On" fires the flash for the still only, without lighting the preview.
     * Everything else — including "off", which CameraX does not default to — is explicit.
     */
    private fun captureFlashMode(mode: String) = when (mode) {
        "auto" -> ImageCapture.FLASH_MODE_AUTO
        "on" -> ImageCapture.FLASH_MODE_ON
        else -> ImageCapture.FLASH_MODE_OFF
    }

    private fun resolution(size: Size) = ResolutionSelector.Builder()
        .setResolutionStrategy(
            ResolutionStrategy(size, ResolutionStrategy.FALLBACK_RULE_CLOSEST_HIGHER_THEN_LOWER)
        )
        .build()

    private fun analyze(image: ImageProxy) {
        image.use {
            val plane = it.planes[0]
            val frame = Mat(it.height, it.width, CvType.CV_8UC1, plane.buffer, plane.rowStride.toLong())
            val crop = it.cropRect
            val visible = frame.submat(Rect(crop.left, crop.top, crop.width(), crop.height()))
            val upright = QuadDetector.upright(visible, it.imageInfo.rotationDegrees)
            val quad = QuadDetector.detect(upright, lastQuad)
            frame.release()
            visible.release()
            upright.release()
            post { show(quad) }
        }
    }

    private fun show(quad: FloatArray?) {
        val previous = lastQuad
        if (quad == null) {
            // Ride over a few missed frames so the outline does not flicker.
            if (previous == null || ++misses < 6) return
            lastQuad = null
            onDetect(false)
        } else {
            misses = 0
            val same = previous != null && Quad.distance(previous, quad) < JUMP
            if (previous != null && !same) {
                // A clearly different shape must hold for a few frames before it
                // replaces the outline, so one stray detection cannot make it jump.
                val waiting = pending
                pendingFrames = if (waiting != null && Quad.distance(waiting, quad) < JUMP) pendingFrames + 1 else 1
                pending = quad
                if (pendingFrames < SWITCH_FRAMES) return
            }
            pending = null
            pendingFrames = 0
            // Damp jitter within the same shape.
            lastQuad = if (same) FloatArray(8) { previous!![it] * 0.5f + quad[it] * 0.5f } else quad
            if (previous == null) onDetect(true)
        }
        overlay.invalidate()
    }

    fun takePhoto(done: (Result<Page>) -> Unit) {
        val capture = capture ?: return done(
            Result.failure(
                IllegalStateException(Language.text(context, R.string.camera_not_ready))
            )
        )
        val live = lastQuad?.copyOf()
        val store = Store.of(context)
        capture.takePicture(stills, object : ImageCapture.OnImageCapturedCallback() {
            override fun onCaptureSuccess(image: ImageProxy) {
                done(runCatching {
                    val bitmap = image.use(::upright)
                    val small = Images.fit(bitmap, 960)
                    val gray = Mat()
                    Utils.bitmapToMat(small, gray)
                    Imgproc.cvtColor(gray, gray, Imgproc.COLOR_RGBA2GRAY)
                    val quad = QuadDetector.detect(gray, live) ?: live ?: Quad.FULL.copyOf()
                    gray.release()
                    store.addPage(bitmap, quad)
                })
            }

            override fun onError(exception: ImageCaptureException) {
                done(Result.failure(exception))
            }
        })
    }

    private fun upright(image: ImageProxy): Bitmap {
        val bitmap = image.toBitmap()
        val crop = image.cropRect
        val matrix = Matrix().apply {
            postRotate(image.imageInfo.rotationDegrees.toFloat())
            val scale = minOf(1f, Images.MAX_SIDE.toFloat() / maxOf(crop.width(), crop.height()))
            postScale(scale, scale)
        }
        return Bitmap.createBitmap(bitmap, crop.left, crop.top, crop.width(), crop.height(), matrix, true)
    }

    private companion object {
        /** Outlives the view, so leaving the screen during a capture is safe. */
        val stills = Executors.newSingleThreadExecutor()

        /** Corner shift, as a share of the frame, that counts as a different shape. */
        const val JUMP = 0.08f

        /** Frames a different shape must persist before the outline moves to it. */
        const val SWITCH_FRAMES = 3
    }

    private inner class Overlay(context: Context) : View(context) {
        private val painter = QuadPainter(resources.displayMetrics.density)
        private val bounds = RectF()
        private var drawn: FloatArray? = null

        override fun onDraw(canvas: Canvas) {
            val target = lastQuad
            if (target == null) {
                drawn = null
                return
            }
            // Ease between detections, which arrive slower than the display refreshes.
            val current = drawn?.let { from -> FloatArray(8) { from[it] + (target[it] - from[it]) * 0.35f } }
                ?: target.copyOf()
            drawn = current
            bounds.set(0f, 0f, width.toFloat(), height.toFloat())
            painter.draw(canvas, current, bounds)
            if (Quad.distance(current, target) > 0.002f) postInvalidateOnAnimation()
        }
    }
}
