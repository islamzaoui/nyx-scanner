package dev.islamzaoui.nyxscanner.modules

import android.content.Context
import com.lynx.jsbridge.LynxMethod
import com.lynx.jsbridge.LynxModule
import com.lynx.react.bridge.Callback
import dev.islamzaoui.nyxscanner.Host
import dev.islamzaoui.nyxscanner.scan.Filters
import dev.islamzaoui.nyxscanner.scan.Images
import dev.islamzaoui.nyxscanner.scan.Page
import dev.islamzaoui.nyxscanner.scan.Quad
import dev.islamzaoui.nyxscanner.scan.QuadDetector
import dev.islamzaoui.nyxscanner.scan.Store
import org.json.JSONArray
import org.json.JSONObject
import org.opencv.android.Utils
import org.opencv.core.Mat
import org.opencv.imgproc.Imgproc
import java.util.concurrent.CompletableFuture
import java.util.concurrent.CompletionException
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicInteger

class NyxImageModule(context: Context) : LynxModule(context) {
    private val android = androidContext(context)
    private val store = Store.of(android)

    @LynxMethod
    fun render(page: String, maxSide: Double, callback: Callback) {
        val parsed = runCatching { Page.fromJson(JSONObject(page)) }.getOrNull()
        if (parsed == null) {
            interactive.reply(callback) {
                store.renderer.render(Page.fromJson(JSONObject(page)), maxSide.toInt()).path
            }
            return
        }
        val side = maxSide.toInt()
        // Coalesce identical renders still in flight (same cache file): the
        // compare-original request and the pager's request for a page whose
        // filter is "original" ask for the very same file, as do the crop
        // screen's warm-up render and the pager's real one. Sharing one
        // future answers every caller once the file exists.
        //
        // Renders are never dropped as "superseded". Keying that by page id
        // made the unfiltered compare render cancel the focused page's
        // render (and vice versa), leaving the viewer blank after a recrop.
        // The JS side keys results by render settings, so a finish that
        // lands late is simply stored under its own key.
        val key = store.renderer.file(parsed, side).path
        val created = CompletableFuture<String>()
        val shared = inflight.putIfAbsent(key, created) ?: created
        if (shared === created) {
            interactive.execute {
                try {
                    created.complete(store.renderer.render(parsed, side).path)
                } catch (error: Throwable) {
                    created.completeExceptionally(error)
                } finally {
                    inflight.remove(key, created)
                }
            }
        }
        shared.whenComplete { path, error ->
            if (error == null) callback.succeed(path)
            else callback.fail((error as? CompletionException)?.cause ?: error)
        }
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
        // One thread: JS requests the focused page first, so it stays at the
        // head of the queue, and identical renders coalesce above. Keeping a
        // single worker leaves cores for UI and image decoding mid-swipe.
        val interactive = Executors.newSingleThreadExecutor()
        val background = Executors.newSingleThreadExecutor { task ->
            Thread(task).apply { priority = Thread.MIN_PRIORITY }
        }
        val latest = AtomicInteger()
        /** Renders currently running or queued, by cache file path. */
        val inflight = ConcurrentHashMap<String, CompletableFuture<String>>()
    }
}
