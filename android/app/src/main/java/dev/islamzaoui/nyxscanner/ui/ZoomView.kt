package dev.islamzaoui.nyxscanner.ui

import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Matrix
import android.graphics.RectF
import android.view.GestureDetector
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.widget.ImageView
import dev.islamzaoui.nyxscanner.scan.Images
import kotlin.concurrent.thread
import kotlin.math.min

/** An image that can be pinched, dragged and double-tapped to read small print. */
@SuppressLint("ViewConstructor", "ClickableViewAccessibility", "AppCompatCustomView")
class ZoomView(context: Context) : ImageView(context) {
    var source = ""
        set(value) {
            if (value == field) return
            field = value
            thread {
                val loaded = runCatching { Images.load(value, Images.MAX_SIDE) }.getOrNull()
                post {
                    if (value == field) {
                        setImageBitmap(loaded)
                        reset()
                    }
                }
            }
        }

    /** Fits the whole image in the view; `zoom` multiplies it. */
    private val base = Matrix()
    private val moved = Matrix()
    private var zoom = 1f
    private var animator: ValueAnimator? = null

    private val pinch = ScaleGestureDetector(context, object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
        override fun onScale(detector: ScaleGestureDetector): Boolean {
            zoomTo(zoom * detector.scaleFactor, detector.focusX, detector.focusY)
            return true
        }
    }).apply { isQuickScaleEnabled = false }

    private val gestures = GestureDetector(context, object : GestureDetector.SimpleOnGestureListener() {
        override fun onDown(event: MotionEvent) = true

        override fun onScroll(first: MotionEvent?, last: MotionEvent, dx: Float, dy: Float): Boolean {
            moved.postTranslate(-dx, -dy)
            apply()
            return true
        }

        override fun onDoubleTap(event: MotionEvent): Boolean {
            animator?.cancel()
            animator = ValueAnimator.ofFloat(zoom, if (zoom > 1.01f) 1f else DOUBLE_TAP_ZOOM).apply {
                duration = 220
                addUpdateListener { zoomTo(it.animatedValue as Float, event.x, event.y) }
                start()
            }
            return true
        }
    })

    init {
        scaleType = ScaleType.MATRIX
    }

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        super.onSizeChanged(w, h, oldw, oldh)
        reset()
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        parent?.requestDisallowInterceptTouchEvent(true)
        if (event.actionMasked == MotionEvent.ACTION_DOWN) animator?.cancel()
        pinch.onTouchEvent(event)
        gestures.onTouchEvent(event)
        return true
    }

    private fun reset() {
        val image = drawable ?: return
        if (width == 0 || height == 0) return
        val w = image.intrinsicWidth.toFloat()
        val h = image.intrinsicHeight.toFloat()
        val scale = min(width / w, height / h)
        base.setScale(scale, scale)
        base.postTranslate((width - w * scale) / 2, (height - h * scale) / 2)
        moved.reset()
        zoom = 1f
        apply()
    }

    private fun zoomTo(target: Float, x: Float, y: Float) {
        val next = target.coerceIn(1f, MAX_ZOOM)
        moved.postScale(next / zoom, next / zoom, x, y)
        zoom = next
        apply()
    }

    /** Draws the current transform, keeping the image centred or covering the view. */
    private fun apply() {
        val image = drawable ?: return
        val matrix = Matrix(base).apply { postConcat(moved) }
        val bounds = RectF(0f, 0f, image.intrinsicWidth.toFloat(), image.intrinsicHeight.toFloat())
        matrix.mapRect(bounds)
        val dx = correction(bounds.left, bounds.right, width.toFloat())
        val dy = correction(bounds.top, bounds.bottom, height.toFloat())
        moved.postTranslate(dx, dy)
        matrix.postTranslate(dx, dy)
        imageMatrix = matrix
    }

    private fun correction(start: Float, end: Float, size: Float) = when {
        end - start <= size -> (size - start - end) / 2
        start > 0 -> -start
        end < size -> size - end
        else -> 0f
    }

    private companion object {
        const val MAX_ZOOM = 8f
        const val DOUBLE_TAP_ZOOM = 3f
    }
}
