package com.nyx.scanner.scan

import org.opencv.core.Core
import org.opencv.core.Mat
import org.opencv.core.MatOfInt
import org.opencv.core.MatOfPoint
import org.opencv.core.MatOfPoint2f
import org.opencv.core.Point
import org.opencv.core.Size
import org.opencv.imgproc.Imgproc
import kotlin.math.abs
import kotlin.math.acos
import kotlin.math.hypot
import kotlin.math.max

/** Finds the largest four-sided shape: paper, ID card, whiteboard or blackboard alike. */
object QuadDetector {
    private const val WORK_SIDE = 480.0
    private const val MIN_AREA = 0.12
    private const val MAX_AREA = 0.985

    fun detect(gray: Mat): FloatArray? {
        val scale = WORK_SIDE / max(gray.width(), gray.height())
        val small = Mat()
        Imgproc.resize(gray, small, Size(), scale, scale, Imgproc.INTER_AREA)
        Imgproc.GaussianBlur(small, small, Size(5.0, 5.0), 0.0)

        val kernel = Imgproc.getStructuringElement(Imgproc.MORPH_RECT, Size(3.0, 3.0))
        val mask = Mat()
        try {
            // Edges first: they work for any mix of page and background brightness.
            val median = median(small)
            Imgproc.Canny(small, mask, max(10.0, median * 0.4), max(40.0, median * 1.1))
            Imgproc.dilate(mask, mask, kernel)
            largest(mask)?.let { return it }

            // Then brightness, for soft edges. Inverted covers dark boards on light walls.
            for (type in intArrayOf(Imgproc.THRESH_BINARY, Imgproc.THRESH_BINARY_INV)) {
                Imgproc.threshold(small, mask, 0.0, 255.0, type or Imgproc.THRESH_OTSU)
                Imgproc.morphologyEx(mask, mask, Imgproc.MORPH_CLOSE, kernel)
                largest(mask)?.let { return it }
            }
            return null
        } finally {
            small.release()
            mask.release()
            kernel.release()
        }
    }

    private fun largest(mask: Mat): FloatArray? {
        val contours = ArrayList<MatOfPoint>()
        val hierarchy = Mat()
        Imgproc.findContours(mask, contours, hierarchy, Imgproc.RETR_LIST, Imgproc.CHAIN_APPROX_SIMPLE)
        hierarchy.release()

        val frame = mask.width().toDouble() * mask.height()
        var best: Array<Point>? = null
        var bestArea = frame * MIN_AREA
        for (contour in contours) {
            val box = Imgproc.boundingRect(contour)
            if (box.width.toDouble() * box.height < bestArea) continue

            val hullIndexes = MatOfInt()
            Imgproc.convexHull(contour, hullIndexes)
            val all = contour.toArray()
            val hull = MatOfPoint2f(*hullIndexes.toArray().map { all[it] }.toTypedArray())
            val approx = MatOfPoint2f()
            Imgproc.approxPolyDP(hull, approx, Imgproc.arcLength(hull, true) * 0.025, true)
            val points = approx.toArray()
            val area = if (points.size == 4) abs(Imgproc.contourArea(approx)) else 0.0
            if (area > bestArea && area < frame * MAX_AREA && plausibleAngles(points)) {
                best = points
                bestArea = area
            }
            hullIndexes.release()
            hull.release()
            approx.release()
        }
        contours.forEach { it.release() }

        val points = best ?: return null
        val flat = FloatArray(8) {
            val point = points[it / 2]
            if (it % 2 == 0) (point.x / mask.width()).toFloat() else (point.y / mask.height()).toFloat()
        }
        return Quad.order(flat)
    }

    private fun plausibleAngles(p: Array<Point>): Boolean = (0..3).all {
        val a = p[(it + 3) % 4]
        val b = p[it]
        val c = p[(it + 1) % 4]
        val dot = (a.x - b.x) * (c.x - b.x) + (a.y - b.y) * (c.y - b.y)
        val lengths = hypot(a.x - b.x, a.y - b.y) * hypot(c.x - b.x, c.y - b.y)
        val degrees = Math.toDegrees(acos((dot / lengths).coerceIn(-1.0, 1.0)))
        degrees in 45.0..135.0
    }

    private fun median(gray: Mat): Double {
        val bytes = ByteArray(gray.total().toInt())
        val flat = if (gray.isContinuous) gray else gray.clone()
        flat.get(0, 0, bytes)
        val histogram = IntArray(256)
        for (byte in bytes) histogram[byte.toInt() and 0xff]++
        var seen = 0
        for (value in 0..255) {
            seen += histogram[value]
            if (seen * 2 >= bytes.size) return value.toDouble()
        }
        return 128.0
    }

    /** Rotates a camera frame upright. */
    fun upright(gray: Mat, degrees: Int): Mat {
        val code = when (degrees) {
            90 -> Core.ROTATE_90_CLOCKWISE
            180 -> Core.ROTATE_180
            270 -> Core.ROTATE_90_COUNTERCLOCKWISE
            else -> return gray.clone()
        }
        return Mat().also { Core.rotate(gray, it, code) }
    }
}
