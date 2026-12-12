package com.nyx.scanner.modules

import android.content.Context
import com.lynx.jsbridge.LynxMethod
import com.lynx.jsbridge.LynxModule
import com.lynx.react.bridge.Callback
import com.nyx.scanner.Host
import com.nyx.scanner.scan.Filters
import com.nyx.scanner.scan.Images
import com.nyx.scanner.scan.Page
import com.nyx.scanner.scan.Quad
import com.nyx.scanner.scan.QuadDetector
import com.nyx.scanner.scan.Store
import org.json.JSONArray
import org.json.JSONObject
import org.opencv.android.Utils
import org.opencv.core.Mat
import org.opencv.imgproc.Imgproc
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicInteger

class NyxImageModule(context: Context) : LynxModule(context) {
    private val android = androidContext(context)
    private val store = Store.of(android)

    @LynxMethod
    fun render(page: String, maxSide: Double, callback: Callback) = interactive.reply(callback) {
        store.renderer.render(Page.fromJson(JSONObject(page)), maxSide.toInt()).path
    }

    /** Renders every filter in the background so that switching to one is instant. */
    @LynxMethod
    fun prerender(page: String, maxSide: Double) {
        val generation = latest.incrementAndGet()
        val base = Page.fromJson(JSONObject(page))
        for (filter in Filters.NAMES) {
            background.execute {
                if (generation == latest.get()) {
                    runCatching { store.renderer.render(base.copy(filter = filter), maxSide.toInt()) }
                }
            }
        }
    }

    /** Lets the user pick photos and returns them as pages. */
    @LynxMethod
    fun importImages(callback: Callback) {
        Host.pickImages { uris ->
            interactive.reply(callback) {
                JSONArray(uris.map { uri ->
                    val bitmap = Images.load(android.contentResolver, uri, Images.MAX_SIDE)
                    val gray = Mat()
                    Utils.bitmapToMat(bitmap, gray)
                    Imgproc.cvtColor(gray, gray, Imgproc.COLOR_RGBA2GRAY)
                    val quad = QuadDetector.detect(gray) ?: Quad.FULL.copyOf()
                    gray.release()
                    store.addPage(bitmap, quad).toJson()
                })
            }
        }
    }

    private companion object {
        val interactive = Executors.newSingleThreadExecutor()
        val background = Executors.newSingleThreadExecutor { task ->
            Thread(task).apply { priority = Thread.MIN_PRIORITY }
        }
        val latest = AtomicInteger()
    }
}
