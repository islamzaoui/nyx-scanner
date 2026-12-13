package dev.islamzaoui.nyxscanner.scan

import org.opencv.core.Core
import org.opencv.core.CvType
import org.opencv.core.Mat
import org.opencv.core.Size
import org.opencv.imgproc.Imgproc
import kotlin.math.max
import kotlin.math.pow

/**
 * Scan filters on 3-channel RGB images. These are classical approximations of
 * CamScanner's; the constants are what to tune against reference output.
 */
object Filters {
    val NAMES = listOf("original", "enhance", "magic", "noshadow", "bw", "eco", "gray")

    /** Below this mean brightness a page is a dark board, where flattening would erase chalk. */
    private const val DARK_PAGE = 90.0

    /** Returns a new image; `source` is not modified. */
    fun apply(name: String, source: Mat): Mat = when (name) {
        "enhance" -> enhance(source)
        "magic" -> magic(source)
        "noshadow" -> noShadow(source)
        "bw" -> blackAndWhite(source)
        "eco" -> eco(source)
        "gray" -> gray(source)
        else -> source.clone()
    }

    private fun enhance(source: Mat): Mat {
        val out = flatten(source, strength = 0.55, perChannel = false)
        levels(out, black = 18.0, white = 238.0, gamma = 1.0)
        saturate(out, 1.1)
        sharpen(out, 0.5)
        return out
    }

    private fun magic(source: Mat): Mat {
        val out = flatten(source, strength = 1.0, perChannel = true)
        levels(out, black = 35.0, white = 228.0, gamma = 1.15)
        saturate(out, 1.35)
        sharpen(out, 0.8)
        return out
    }

    private fun noShadow(source: Mat): Mat {
        val out = flatten(source, strength = 1.0, perChannel = false)
        levels(out, black = 8.0, white = 248.0, gamma = 1.0)
        return out
    }

    private fun blackAndWhite(source: Mat): Mat {
        val gray = gray(source)
        val flat = flatten(gray, strength = 1.0, perChannel = false)
        gray.release()
        if (isDark(flat)) {
            Imgproc.threshold(flat, flat, 0.0, 255.0, Imgproc.THRESH_BINARY or Imgproc.THRESH_OTSU)
        } else {
            // A steep ramp instead of a hard cut keeps glyph edges smooth.
            sharpen(flat, 0.6)
            levels(flat, black = 150.0, white = 212.0, gamma = 1.0)
        }
        return flat
    }

    private fun eco(source: Mat): Mat {
        val gray = gray(source)
        val flat = flatten(gray, strength = 1.0, perChannel = false)
        gray.release()
        levels(flat, black = 40.0, white = 215.0, gamma = 1.0)
        // Lift ink towards mid gray so printing uses less of it.
        if (!isDark(flat)) flat.convertTo(flat, -1, 0.72, 255 * 0.28)
        return flat
    }

    private fun gray(source: Mat): Mat {
        if (source.channels() == 1) return source.clone()
        return Mat().also { Imgproc.cvtColor(source, it, Imgproc.COLOR_RGB2GRAY) }
    }

    private fun isDark(image: Mat): Boolean {
        val mean = Core.mean(image)
        val value = if (image.channels() == 1) mean.`val`[0] else (mean.`val`[0] + mean.`val`[1] + mean.`val`[2]) / 3
        return value < DARK_PAGE
    }

    /**
     * Divides out uneven lighting and shadows. `strength` blends towards the flattened
     * result; `perChannel` also removes colour casts from the paper.
     */
    private fun flatten(source: Mat, strength: Double, perChannel: Boolean): Mat {
        if (isDark(source)) return source.clone()

        // The illumination is smooth, so it is estimated on a small copy without the ink.
        val scale = minOf(1.0, 320.0 / max(source.width(), source.height()))
        val small = Mat()
        Imgproc.resize(source, small, Size(), scale, scale, Imgproc.INTER_AREA)
        if (!perChannel && small.channels() == 3) {
            Imgproc.cvtColor(small, small, Imgproc.COLOR_RGB2GRAY)
        }
        val kernel = Imgproc.getStructuringElement(Imgproc.MORPH_ELLIPSE, Size(11.0, 11.0))
        Imgproc.morphologyEx(small, small, Imgproc.MORPH_CLOSE, kernel)
        Imgproc.medianBlur(small, small, 11)
        Imgproc.GaussianBlur(small, small, Size(0.0, 0.0), 5.0)

        val background = Mat()
        Imgproc.resize(small, background, source.size(), 0.0, 0.0, Imgproc.INTER_LINEAR)
        if (background.channels() == 1 && source.channels() == 3) {
            Imgproc.cvtColor(background, background, Imgproc.COLOR_GRAY2RGB)
        }
        val out = Mat()
        Core.divide(source, background, out, 255.0, CvType.CV_8U)
        if (strength < 1.0) Core.addWeighted(out, strength, source, 1 - strength, 0.0, out)
        small.release()
        background.release()
        kernel.release()
        return out
    }

    /** Maps `black..white` to 0..255, in place. */
    private fun levels(image: Mat, black: Double, white: Double, gamma: Double) {
        val table = ByteArray(256) {
            val t = ((it - black) / (white - black)).coerceIn(0.0, 1.0)
            (t.pow(gamma) * 255).toInt().toByte()
        }
        val lut = Mat(1, 256, CvType.CV_8U)
        lut.put(0, 0, table)
        Core.LUT(image, lut, image)
        lut.release()
    }

    private fun saturate(image: Mat, factor: Double) {
        if (image.channels() != 3) return
        val gray = Mat()
        Imgproc.cvtColor(image, gray, Imgproc.COLOR_RGB2GRAY)
        Imgproc.cvtColor(gray, gray, Imgproc.COLOR_GRAY2RGB)
        Core.addWeighted(image, factor, gray, 1 - factor, 0.0, image)
        gray.release()
    }

    private fun sharpen(image: Mat, amount: Double) {
        val blurred = Mat()
        // Proportional to the image, so previews and exports look alike.
        val sigma = max(image.width(), image.height()) / 1100.0
        Imgproc.GaussianBlur(image, blurred, Size(0.0, 0.0), sigma)
        Core.addWeighted(image, 1 + amount, blurred, -amount, 0.0, image)
        blurred.release()
    }
}
