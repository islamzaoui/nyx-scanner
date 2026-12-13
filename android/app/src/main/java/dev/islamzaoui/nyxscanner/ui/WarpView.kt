package dev.islamzaoui.nyxscanner.ui

import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.view.View
import android.view.animation.AccelerateDecelerateInterpolator
import dev.islamzaoui.nyxscanner.scan.Images
import dev.islamzaoui.nyxscanner.scan.Quad
import kotlin.concurrent.thread
import kotlin.math.min

/** Animates the photographed page from where it lies to a flat, centred top-down view. */
@SuppressLint("ViewConstructor")
class WarpView(context: Context) : View(context) {
    var onFinish: () -> Unit = {}

    private var bitmap: Bitmap? = null
    private var quad = Quad.FULL
    private var key = ""
    private var progress = 0f
    private var animator: ValueAnimator? = null

    private val paint = Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG)
    private val painter = QuadPainter(resources.displayMetrics.density)
    private val matrix = Matrix()
    private val clip = Path()

    fun show(source: String, corners: FloatArray) {
        val next = source + corners.contentHashCode()
        if (next == key || source.isEmpty()) return
        key = next
        animator?.cancel()
        bitmap = null
        progress = 0f
        invalidate()
        thread {
            val loaded = runCatching { Images.load(source, 1280) }.getOrNull()
            post {
                if (next != key) return@post
                bitmap = loaded
                quad = corners
                if (loaded == null) onFinish() else animate0()
            }
        }
    }

    private fun animate0() {
        animator = ValueAnimator.ofFloat(0f, 1f).apply {
            startDelay = 250
            duration = 750
            interpolator = AccelerateDecelerateInterpolator()
            addUpdateListener {
                progress = it.animatedValue as Float
                invalidate()
                if (progress >= 1f) {
                    removeAllUpdateListeners()
                    postDelayed({ onFinish() }, 200)
                }
            }
            start()
        }
    }

    override fun onDetachedFromWindow() {
        animator?.cancel()
        super.onDetachedFromWindow()
    }

    override fun onDraw(canvas: Canvas) {
        val bitmap = bitmap ?: return
        val inset = 24 * resources.displayMetrics.density
        val availableWidth = width - 2 * inset
        val availableHeight = height - 2 * inset

        // Start: the whole photo fitted to the view, page where it was shot.
        val photoScale = min(availableWidth / bitmap.width, availableHeight / bitmap.height)
        val photoLeft = (width - bitmap.width * photoScale) / 2
        val photoTop = (height - bitmap.height * photoScale) / 2

        // End: the page alone, upright and as large as fits.
        val (pageWidth, pageHeight) = Quad.outputSize(quad, bitmap.width, bitmap.height)
        val pageScale = min(availableWidth / pageWidth, availableHeight / pageHeight)
        val w = pageWidth * pageScale
        val h = pageHeight * pageScale
        val target = floatArrayOf(
            (width - w) / 2, (height - h) / 2,
            (width + w) / 2, (height - h) / 2,
            (width + w) / 2, (height + h) / 2,
            (width - w) / 2, (height + h) / 2
        )

        val from = FloatArray(8) { quad[it] * if (it % 2 == 0) bitmap.width else bitmap.height }
        val now = FloatArray(8) {
            val start = (if (it % 2 == 0) photoLeft else photoTop) + from[it] * photoScale
            start + (target[it] - start) * progress
        }
        matrix.setPolyToPoly(from, 0, now, 0, 4)

        // The surroundings fade out while the page lifts off them.
        paint.alpha = ((1 - progress) * 110).toInt()
        canvas.drawBitmap(bitmap, matrix, paint)

        clip.rewind()
        clip.moveTo(now[0], now[1])
        for (i in 1..3) clip.lineTo(now[i * 2], now[i * 2 + 1])
        clip.close()
        canvas.save()
        canvas.clipPath(clip)
        paint.alpha = 255
        canvas.drawBitmap(bitmap, matrix, paint)
        canvas.restore()

        if (progress < 1f) {
            val outline = FloatArray(8) { now[it] / if (it % 2 == 0) width else height }
            painter.draw(canvas, outline, android.graphics.RectF(0f, 0f, width.toFloat(), height.toFloat()))
        }
    }
}
