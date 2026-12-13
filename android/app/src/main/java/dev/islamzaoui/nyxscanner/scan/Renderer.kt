package dev.islamzaoui.nyxscanner.scan

import android.graphics.Bitmap
import android.util.Log
import org.json.JSONArray
import org.json.JSONObject
import org.opencv.android.Utils
import org.opencv.core.Core
import org.opencv.core.CvType
import org.opencv.core.Mat
import org.opencv.core.MatOfPoint2f
import org.opencv.core.Point
import org.opencv.core.Size
import org.opencv.imgproc.Imgproc
import java.io.File
import kotlin.math.max

/** One scanned page. The original is never modified; edits are applied when rendering. */
data class Page(
    val id: String,
    val original: String,
    val quad: FloatArray,
    val filter: String,
    val rotation: Int
) {
    fun toJson(): JSONObject = JSONObject()
        .put("id", id)
        .put("original", original)
        .put("quad", JSONArray(quad.map { it.toDouble() }))
        .put("filter", filter)
        .put("rotation", rotation)

    companion object {
        fun fromJson(json: JSONObject): Page {
            val quad = json.getJSONArray("quad")
            return Page(
                id = json.getString("id"),
                original = json.getString("original"),
                quad = FloatArray(8) { quad.getDouble(it).toFloat() },
                filter = json.optString("filter", "original"),
                rotation = json.optInt("rotation", 0)
            )
        }
    }
}

/** Turns pages into flattened, filtered, rotated JPEGs, cached by their settings. */
class Renderer(private val cacheDir: File) {
    init {
        // Cap OpenCV's internal pool: renders run alongside UI and image
        // decoding, and saturating every core starved both (paging hitches).
        Core.setNumThreads(2)
    }

    /** The last flattened page, so switching filters does not warp again. */
    private var flatKey = ""
    private var flat: Mat? = null

    fun file(page: Page, maxSide: Int): File {
        val settings = "${page.quad.contentHashCode()}_${page.rotation}_${page.filter}"
        return File(cacheDir, "${page.id}_${maxSide}_$settings.jpg")
    }

    // Interactive and prerender threads can ask for the same file at once;
    // striped locks make one render it while the other waits for the cache.
    private val renderLocks = Array(32) { Any() }

    fun render(page: Page, maxSide: Int): File {
        val file = file(page, maxSide)
        if (file.exists()) return file
        val lock = renderLocks[(file.path.hashCode() and Int.MAX_VALUE) % renderLocks.size]
        return synchronized(lock) { renderMissing(page, maxSide, file) }
    }

    private fun renderMissing(page: Page, maxSide: Int, file: File): File {
        if (file.exists()) return file

        val started = System.currentTimeMillis()
        val source = flattened(page, maxSide)
        val filtered = Filters.apply(page.filter, source)
        source.release()
        val code = when (page.rotation) {
            90 -> Core.ROTATE_90_CLOCKWISE
            180 -> Core.ROTATE_180
            270 -> Core.ROTATE_90_COUNTERCLOCKWISE
            else -> null
        }
        if (code != null) Core.rotate(filtered, filtered, code)

        val bitmap = Bitmap.createBitmap(filtered.width(), filtered.height(), Bitmap.Config.ARGB_8888)
        Utils.matToBitmap(filtered, bitmap)
        filtered.release()
        Images.saveJpeg(bitmap, file)
        bitmap.recycle()
        Log.i("NyxScanner", "render ${page.filter} @$maxSide ${System.currentTimeMillis() - started}ms")
        return file
    }

    /** Returns a copy the caller releases. */
    private fun flattened(page: Page, maxSide: Int): Mat {
        val key = "${page.id}_${maxSide}_${page.quad.contentHashCode()}"
        synchronized(this) {
            flat?.takeIf { flatKey == key }?.let { return it.clone() }
        }
        val result = warp(page, maxSide)
        synchronized(this) {
            flat?.release()
            flat = result.clone()
            flatKey = key
        }
        return result
    }

    private fun warp(page: Page, maxSide: Int): Mat {
        // Decode larger than the output, because the page covers only part of the photo.
        val bitmap = Images.load(page.original, minOf(Images.MAX_SIDE, maxSide * 3 / 2))
        val source = Mat()
        Utils.bitmapToMat(bitmap, source)
        bitmap.recycle()
        Imgproc.cvtColor(source, source, Imgproc.COLOR_RGBA2RGB)

        var (width, height) = Quad.outputSize(page.quad, source.width(), source.height())
        val scale = minOf(1.0, maxSide.toDouble() / max(width, height))
        width = max(1, (width * scale).toInt())
        height = max(1, (height * scale).toInt())

        val from = MatOfPoint2f(*Array(4) {
            Point(
                (page.quad[it * 2] * source.width()).toDouble(),
                (page.quad[it * 2 + 1] * source.height()).toDouble()
            )
        })
        val to = MatOfPoint2f(
            Point(0.0, 0.0),
            Point(width.toDouble(), 0.0),
            Point(width.toDouble(), height.toDouble()),
            Point(0.0, height.toDouble())
        )
        val transform = Imgproc.getPerspectiveTransform(from, to)
        val out = Mat(height, width, CvType.CV_8UC3)
        Imgproc.warpPerspective(source, out, transform, Size(width.toDouble(), height.toDouble()), Imgproc.INTER_LINEAR, Core.BORDER_REPLICATE)
        source.release()
        from.release()
        to.release()
        transform.release()
        return out
    }
}
