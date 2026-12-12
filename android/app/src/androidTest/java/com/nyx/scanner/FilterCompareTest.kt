package com.nyx.scanner

import android.graphics.Bitmap
import android.util.Log
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.nyx.scanner.scan.Filters
import com.nyx.scanner.scan.Images
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.opencv.android.OpenCVLoader
import org.opencv.android.Utils
import org.opencv.core.Mat
import org.opencv.imgproc.Imgproc
import java.io.File

/**
 * Runs every filter on each `filter-refs/<page>/original.jpg` pushed to the app's
 * external files, for comparison with CamScanner. See `scripts/compare-filters.sh`.
 */
@RunWith(AndroidJUnit4::class)
class FilterCompareTest {
    @Test
    fun renderReferences() {
        assertTrue(OpenCVLoader.initLocal())
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val root = File(context.getExternalFilesDir(null), "filter-refs")
        for (page in root.listFiles().orEmpty()) {
            val original = File(page, "original.jpg")
            if (!original.exists()) continue
            val bitmap = Images.load(original.path, Images.MAX_SIDE)
            val source = Mat()
            Utils.bitmapToMat(bitmap, source)
            Imgproc.cvtColor(source, source, Imgproc.COLOR_RGBA2RGB)
            for (name in Filters.NAMES) {
                val started = System.currentTimeMillis()
                val result = Filters.apply(name, source)
                Log.i("NyxScanner", "${page.name}/$name ${System.currentTimeMillis() - started}ms")
                val out = Bitmap.createBitmap(result.width(), result.height(), Bitmap.Config.ARGB_8888)
                Utils.matToBitmap(result, out)
                Images.saveJpeg(out, File(page, "ours_$name.jpg"))
                result.release()
            }
            source.release()
        }
    }
}
