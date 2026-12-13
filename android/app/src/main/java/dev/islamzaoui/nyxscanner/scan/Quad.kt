package dev.islamzaoui.nyxscanner.scan

import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.hypot
import kotlin.math.max

/**
 * Document corners as `[x0, y0, ... x3, y3]` in top-left, top-right, bottom-right,
 * bottom-left order, normalised to 0..1 of the upright source image.
 */
object Quad {
    val FULL = floatArrayOf(0f, 0f, 1f, 0f, 1f, 1f, 0f, 1f)

    /** Orders four arbitrary points clockwise, starting with the one nearest the top left. */
    fun order(points: FloatArray): FloatArray {
        val cx = (points[0] + points[2] + points[4] + points[6]) / 4
        val cy = (points[1] + points[3] + points[5] + points[7]) / 4
        val clockwise = (0..3).sortedBy { atan2(points[it * 2 + 1] - cy, points[it * 2] - cx) }
        val first = (0..3).minBy { points[clockwise[it] * 2] + points[clockwise[it] * 2 + 1] }
        return FloatArray(8) { points[clockwise[(first + it / 2) % 4] * 2 + it % 2] }
    }

    /** Size in pixels of the flattened page cut out of a `width` x `height` image. */
    fun outputSize(quad: FloatArray, width: Int, height: Int): Pair<Int, Int> {
        fun edge(a: Int, b: Int) =
            hypot((quad[a * 2] - quad[b * 2]) * width, (quad[a * 2 + 1] - quad[b * 2 + 1]) * height)
        val w = max(edge(0, 1), edge(3, 2))
        val h = max(edge(0, 3), edge(1, 2))
        return max(w.toInt(), 1) to max(h.toInt(), 1)
    }

    /** Largest distance any corner moved. */
    fun distance(a: FloatArray, b: FloatArray): Float =
        (0 until 8).maxOf { abs(a[it] - b[it]) }

    fun parse(text: String): FloatArray {
        val values = text.split(',').mapNotNull { it.trim().toFloatOrNull() }
        return if (values.size == 8) values.toFloatArray() else FULL.copyOf()
    }
}
