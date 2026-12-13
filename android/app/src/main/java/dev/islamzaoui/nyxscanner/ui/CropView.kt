package dev.islamzaoui.nyxscanner.ui

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.view.MotionEvent
import android.view.View
import dev.islamzaoui.nyxscanner.scan.Images
import dev.islamzaoui.nyxscanner.scan.Quad
import kotlin.concurrent.thread
import kotlin.math.hypot
import kotlin.math.min

/** The original photo with draggable corners and a magnifier, all drawn natively. */
@SuppressLint("ViewConstructor", "ClickableViewAccessibility")
class CropView(context: Context) : View(context) {
    var quad = Quad.FULL.copyOf()
        set(value) {
            field = value
            invalidate()
        }

    var source = ""
        set(value) {
            if (value == field) return
            field = value
            thread {
                val loaded = runCatching { Images.load(value, 1600) }.getOrNull()
                post {
                    if (value == field) {
                        bitmap = loaded
                        invalidate()
                    }
                }
            }
        }

    private val density = resources.displayMetrics.density
    private val painter = QuadPainter(density)
    private var bitmap: Bitmap? = null
    private val bounds = RectF()
    private var dragging = -1

    private val image = Paint(Paint.FILTER_BITMAP_FLAG)
    private val handle = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE }
    private val ring = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 2 * density
        color = ACCENT
    }

    override fun onDraw(canvas: Canvas) {
        val bitmap = bitmap ?: return
        val inset = 20 * density
        val scale = min((width - 2 * inset) / bitmap.width, (height - 2 * inset) / bitmap.height)
        val w = bitmap.width * scale
        val h = bitmap.height * scale
        bounds.set((width - w) / 2, (height - h) / 2, (width + w) / 2, (height + h) / 2)

        canvas.drawBitmap(bitmap, null, bounds, image)
        painter.draw(canvas, quad, bounds)
        for (i in 0..3) {
            canvas.drawCircle(x(i), y(i), 9 * density, handle)
            canvas.drawCircle(x(i), y(i), 9 * density, ring)
        }
        if (dragging >= 0) drawLoupe(canvas, bitmap)
    }

    /** A zoomed circle in the corner away from the finger. */
    private fun drawLoupe(canvas: Canvas, bitmap: Bitmap) {
        val radius = 56 * density
        val cx = if (x(dragging) < width / 2) width - radius - 8 * density else radius + 8 * density
        val cy = radius + 8 * density
        val clip = Path().apply { addCircle(cx, cy, radius, Path.Direction.CW) }
        canvas.save()
        canvas.clipPath(clip)
        canvas.drawColor(Color.BLACK)
        canvas.translate(cx, cy)
        canvas.scale(2.5f, 2.5f)
        canvas.translate(-x(dragging), -y(dragging))
        canvas.drawBitmap(bitmap, null, bounds, image)
        painter.draw(canvas, quad, bounds)
        canvas.restore()
        canvas.drawCircle(cx, cy, radius, ring)
        canvas.drawLine(cx - 8 * density, cy, cx + 8 * density, cy, ring)
        canvas.drawLine(cx, cy - 8 * density, cx, cy + 8 * density, ring)
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                val nearest = (0..3).minBy { hypot(x(it) - event.x, y(it) - event.y) }
                if (hypot(x(nearest) - event.x, y(nearest) - event.y) > 48 * density) return false
                dragging = nearest
                parent?.requestDisallowInterceptTouchEvent(true)
            }
            MotionEvent.ACTION_MOVE -> if (dragging >= 0 && bounds.width() > 0) {
                val next = quad.copyOf()
                next[dragging * 2] = ((event.x - bounds.left) / bounds.width()).coerceIn(0f, 1f)
                next[dragging * 2 + 1] = ((event.y - bounds.top) / bounds.height()).coerceIn(0f, 1f)
                quad = next
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> dragging = -1
        }
        invalidate()
        return true
    }

    private fun x(corner: Int) = bounds.left + quad[corner * 2] * bounds.width()

    private fun y(corner: Int) = bounds.top + quad[corner * 2 + 1] * bounds.height()
}
