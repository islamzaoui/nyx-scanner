package dev.islamzaoui.nyxscanner.ui

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF

val ACCENT = Color.rgb(0x1f, 0xc7, 0xa8)

/** Draws a normalised quad inside `bounds`. */
class QuadPainter(density: Float) {
    private val path = Path()
    private val stroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 2.5f * density
        strokeJoin = Paint.Join.ROUND
        color = ACCENT
    }
    private val fill = Paint().apply {
        style = Paint.Style.FILL
        color = Color.argb(28, Color.red(ACCENT), Color.green(ACCENT), Color.blue(ACCENT))
    }

    fun draw(canvas: Canvas, quad: FloatArray, bounds: RectF) {
        path.rewind()
        for (i in 0..3) {
            val x = bounds.left + quad[i * 2] * bounds.width()
            val y = bounds.top + quad[i * 2 + 1] * bounds.height()
            if (i == 0) path.moveTo(x, y) else path.lineTo(x, y)
        }
        path.close()
        canvas.drawPath(path, fill)
        canvas.drawPath(path, stroke)
    }
}
