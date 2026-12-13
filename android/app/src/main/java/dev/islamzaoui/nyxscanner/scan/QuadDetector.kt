package dev.islamzaoui.nyxscanner.scan

import org.opencv.core.Core
import org.opencv.core.Mat
import org.opencv.core.MatOfInt
import org.opencv.core.MatOfPoint
import org.opencv.core.MatOfPoint2f
import org.opencv.core.Point
import org.opencv.core.Scalar
import org.opencv.core.Size
import org.opencv.imgproc.Imgproc
import kotlin.math.abs
import kotlin.math.acos
import kotlin.math.hypot
import kotlin.math.max

/** Finds the largest four-sided shape: paper, notebook, ID card, whiteboard or blackboard. */
object QuadDetector {
    private const val WORK_SIDE = 480.0
    private const val MIN_AREA = 0.12
    private const val MAX_AREA = 0.985

    /**
     * Every side must separate two different-looking areas for at least this share
     * of its length. Kept low: it only has to reject sides drawn across open paper.
     */
    private const val MIN_SIDE_CONTRAST = 0.45

    /** Corner shift, as a share of the frame, still counted as the same shape. */
    private const val SAME_SHAPE = 0.06

    /** How much the shape found last frame is preferred, to keep the outline steady. */
    private const val CONTINUITY_BONUS = 1.2

    /** `previous` is the quad found on the last frame, if any; it steadies the choice. */
    fun detect(gray: Mat, previous: FloatArray? = null): FloatArray? {
        val scale = WORK_SIDE / max(gray.width(), gray.height())
        val small = Mat()
        Imgproc.resize(gray, small, Size(), scale, scale, Imgproc.INTER_AREA)
        Imgproc.GaussianBlur(small, small, Size(5.0, 5.0), 0.0)

        val kernel = Imgproc.getStructuringElement(Imgproc.MORPH_RECT, Size(3.0, 3.0))
        val flat = Mat()
        val edges = Mat()
        val flatEdges = Mat()
        val mask = Mat()
        try {
            // Edges first: they work for any mix of page and background brightness.
            // A shadow cuts the contrast of the border it covers, so raw edges alone
            // often close only around the lit part of the page. Dividing out the
            // lighting turns contrast into a ratio, which a shadow leaves intact.
            flatten(small, flat)
            canny(small, edges, kernel)
            canny(flat, flatEdges, kernel)
            Core.bitwise_or(edges, flatEdges, mask)

            // The largest shape wins, as the lit part of a page sits inside the whole
            // page. Hulls of contours that ran into clutter (a book behind a notebook)
            // can be larger still, but one of their sides cuts across plain paper,
            // so the contrast check drops them.
            val sides = SideCheck(small, flat)
            val candidates = ArrayList<Candidate>()
            for (source in arrayOf(edges, flatEdges, mask)) collect(source, candidates)
            candidates
                .filter { sides.plausible(it.corners) }
                .maxByOrNull { it.rank(previous) }
                ?.let { return it.corners }

            // Then brightness, for soft edges. Inverted covers dark boards on light walls.
            for (type in intArrayOf(Imgproc.THRESH_BINARY, Imgproc.THRESH_BINARY_INV)) {
                Imgproc.threshold(small, mask, 0.0, 255.0, type or Imgproc.THRESH_OTSU)
                Imgproc.morphologyEx(mask, mask, Imgproc.MORPH_CLOSE, kernel)
                candidates.clear()
                collect(mask, candidates)
                candidates
                    .filter { sides.plausible(it.corners) }
                    .maxByOrNull { it.area }
                    ?.let { return it.corners }
            }
            return null
        } finally {
            small.release()
            flat.release()
            edges.release()
            flatEdges.release()
            mask.release()
            kernel.release()
        }
    }

    /** Corners are ordered and normalised; `area` is a share of the frame. */
    private class Candidate(val corners: FloatArray, val area: Double) {
        fun rank(previous: FloatArray?): Double {
            val same = previous != null && Quad.distance(previous, corners) < SAME_SHAPE
            return if (same) area * CONTINUITY_BONUS else area
        }
    }

    /**
     * Compares the image just inside and just outside each side. A real border
     * separates page from background along most of its length, even where its
     * edge is too faint for Canny; a side across a page has paper on both sides.
     */
    private class SideCheck(raw: Mat, flat: Mat) {
        private val width = raw.width()
        private val height = raw.height()
        private val raw = bytes(raw)
        private val flat = bytes(flat)

        fun plausible(corners: FloatArray): Boolean {
            val cx = (corners[0] + corners[2] + corners[4] + corners[6]) / 4 * width
            val cy = (corners[1] + corners[3] + corners[5] + corners[7]) / 4 * height
            return (0..3).all { side ->
                val next = (side + 1) % 4
                contrast(
                    corners[side * 2] * width, corners[side * 2 + 1] * height,
                    corners[next * 2] * width, corners[next * 2 + 1] * height,
                    cx, cy,
                ) >= MIN_SIDE_CONTRAST
            }
        }

        private fun contrast(ax: Float, ay: Float, bx: Float, by: Float, cx: Float, cy: Float): Double {
            val length = hypot(bx - ax, by - ay)
            if (length < 1f) return 0.0
            // Unit normal, flipped to point into the quad.
            var nx = -(by - ay) / length
            var ny = (bx - ax) / length
            if ((cx - ax) * nx + (cy - ay) * ny < 0) {
                nx = -nx
                ny = -ny
            }
            // Skip the ends: corners are rounded, folded or clipped by the frame.
            val steps = max(8, (length / 2).toInt())
            var checked = 0
            var differ = 0
            for (i in 0..steps) {
                val t = 0.1f + 0.8f * i / steps
                val x = ax + (bx - ax) * t
                val y = ay + (by - ay) * t
                val ix = x + nx * OFFSET
                val iy = y + ny * OFFSET
                val ox = x - nx * OFFSET
                val oy = y - ny * OFFSET
                // A side along the frame edge has no outside to compare with.
                if (!inside(ix, iy) || !inside(ox, oy)) continue
                checked++
                val rawGap = abs(at(raw, ix, iy) - at(raw, ox, oy))
                val flatGap = abs(at(flat, ix, iy) - at(flat, ox, oy))
                if (rawGap >= RAW_GAP || flatGap >= FLAT_GAP) differ++
            }
            // Mostly off-frame: nothing to judge, so do not reject it.
            return if (checked < steps / 3) 1.0 else differ.toDouble() / checked
        }

        private fun inside(x: Float, y: Float) = x >= 0 && y >= 0 && x < width && y < height

        private fun at(pixels: ByteArray, x: Float, y: Float) =
            pixels[y.toInt() * width + x.toInt()].toInt() and 0xff

        private fun bytes(mat: Mat) = ByteArray(width * height).also {
            (if (mat.isContinuous) mat else mat.clone()).get(0, 0, it)
        }

        private companion object {
            /** Pixels, at the working size, between each sample and the side. */
            const val OFFSET = 4f

            /** Brightness steps that tell two areas apart in the raw and flattened images. */
            const val RAW_GAP = 14
            const val FLAT_GAP = 18
        }
    }

    private fun canny(src: Mat, dst: Mat, kernel: Mat) {
        val median = median(src)
        Imgproc.Canny(src, dst, max(10.0, median * 0.4), max(40.0, median * 1.1))
        Imgproc.dilate(dst, dst, kernel)
    }

    /** Divides out slow lighting changes such as shadows, leaving local contrast. */
    private fun flatten(src: Mat, dst: Mat) {
        // Blurring a tiny copy and scaling it back is a cheap, very wide blur.
        val tiny = Mat()
        val light = Mat()
        Imgproc.resize(src, tiny, Size(), 1.0 / 16, 1.0 / 16, Imgproc.INTER_AREA)
        Imgproc.GaussianBlur(tiny, tiny, Size(5.0, 5.0), 0.0)
        Imgproc.resize(tiny, light, src.size(), 0.0, 0.0, Imgproc.INTER_LINEAR)
        // Keep pitch-black areas from blowing up noise.
        Core.max(light, Scalar(24.0), light)
        Core.divide(src, light, dst, 128.0)
        tiny.release()
        light.release()
    }

    /** Adds every plausible four-sided shape outlined in `mask`. */
    private fun collect(mask: Mat, into: MutableList<Candidate>) {
        val contours = ArrayList<MatOfPoint>()
        val hierarchy = Mat()
        Imgproc.findContours(mask, contours, hierarchy, Imgproc.RETR_LIST, Imgproc.CHAIN_APPROX_SIMPLE)
        hierarchy.release()

        val w = mask.width().toDouble()
        val h = mask.height().toDouble()
        val frame = w * h
        for (contour in contours) {
            val box = Imgproc.boundingRect(contour)
            if (box.width.toDouble() * box.height < frame * MIN_AREA) continue

            val hullIndexes = MatOfInt()
            Imgproc.convexHull(contour, hullIndexes)
            val all = contour.toArray()
            val hull = MatOfPoint2f(*hullIndexes.toArray().map { all[it] }.toTypedArray())
            val approx = MatOfPoint2f()
            Imgproc.approxPolyDP(hull, approx, Imgproc.arcLength(hull, true) * 0.025, true)
            val points = approx.toArray()
            val area = if (points.size == 4) abs(Imgproc.contourArea(approx)) else 0.0
            if (area > frame * MIN_AREA && area < frame * MAX_AREA && plausibleAngles(points)) {
                val flat = FloatArray(8) {
                    val point = points[it / 2]
                    if (it % 2 == 0) (point.x / w).toFloat() else (point.y / h).toFloat()
                }
                into += Candidate(Quad.order(flat), area / frame)
            }
            hullIndexes.release()
            hull.release()
            approx.release()
        }
        contours.forEach { it.release() }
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
