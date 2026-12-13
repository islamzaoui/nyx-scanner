package dev.islamzaoui.nyxscanner.modules

import android.Manifest
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.graphics.BitmapFactory
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.annotation.RequiresApi
import androidx.core.content.FileProvider
import com.lynx.jsbridge.LynxMethod
import com.lynx.jsbridge.LynxModule
import com.lynx.react.bridge.Callback
import dev.islamzaoui.nyxscanner.Host
import dev.islamzaoui.nyxscanner.Language
import dev.islamzaoui.nyxscanner.R
import dev.islamzaoui.nyxscanner.scan.Images
import dev.islamzaoui.nyxscanner.scan.JpegPage
import dev.islamzaoui.nyxscanner.scan.Page
import dev.islamzaoui.nyxscanner.scan.PdfWriter
import dev.islamzaoui.nyxscanner.scan.Store
import org.json.JSONArray
import java.io.File
import java.io.IOException
import java.io.OutputStream
import java.util.concurrent.Executors

class NyxExportModule(context: Context) : LynxModule(context) {
    private val android = androidContext(context)
    private val store = Store.of(android)

    @LynxMethod
    fun toGallery(name: String, pages: String, callback: Callback) = withStorage(callback) {
        val files = renderFull(pages)
        files.forEachIndexed { index, file ->
            val suffix = if (files.size > 1) " (${index + 1})" else ""
            publish("${safe(name)}$suffix.jpg", "image/jpeg", Environment.DIRECTORY_PICTURES) { out ->
                file.inputStream().use { it.copyTo(out) }
            }
        }
        "Pictures/$FOLDER"
    }

    @LynxMethod
    fun toPdf(name: String, pages: String, callback: Callback) = withStorage(callback) {
        val images = jpegPages(renderFull(pages))
        publish("${safe(name)}.pdf", "application/pdf", Environment.DIRECTORY_DOWNLOADS) { out ->
            PdfWriter.write(out, images)
        }
        "Download/$FOLDER"
    }

    @LynxMethod
    fun share(name: String, pages: String, callback: Callback) = worker.reply(callback) {
        send(name, listOf(writeShared(shareDirectory(), name, pages)))
        null
    }

    /**
     * Shares several documents at once, one PDF each. `ids` is a JSON array;
     * `title` is the page's translated chooser title for sharing several.
     */
    @LynxMethod
    fun shareDocs(ids: String, title: String, callback: Callback) = worker.reply(callback) {
        val items = JSONArray(ids)
        val directory = shareDirectory()
        val files = (0 until items.length()).map {
            val doc = store.get(items.getString(it))
            writeShared(directory, doc.getString("name"), doc.getJSONArray("pages").toString())
        }
        send(files.singleOrNull()?.nameWithoutExtension ?: title, files)
        null
    }

    private fun shareDirectory() = File(android.cacheDir, "share").apply {
        deleteRecursively()
        mkdirs()
    }

    private fun writeShared(directory: File, name: String, pages: String): File {
        var file = File(directory, "${safe(name)}.pdf")
        var copy = 2
        while (file.exists()) file = File(directory, "${safe(name)} (${copy++}).pdf")
        file.outputStream().use { PdfWriter.write(it, jpegPages(renderFull(pages))) }
        return file
    }

    private fun send(title: String, files: List<File>) {
        val uris = files.map { FileProvider.getUriForFile(android, "${android.packageName}.files", it) }
        val intent = if (uris.size == 1) {
            Intent(Intent.ACTION_SEND).putExtra(Intent.EXTRA_STREAM, uris.first())
        } else {
            Intent(Intent.ACTION_SEND_MULTIPLE)
                .putParcelableArrayListExtra(Intent.EXTRA_STREAM, ArrayList(uris))
        }
        intent.setType("application/pdf").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        Host.activity?.let { it.runOnUiThread { it.startActivity(Intent.createChooser(intent, title)) } }
    }

    private fun renderFull(pages: String): List<File> {
        val items = JSONArray(pages)
        return (0 until items.length()).map {
            store.renderer.render(Page.fromJson(items.getJSONObject(it)), Images.MAX_SIDE)
        }
    }

    private fun jpegPages(files: List<File>) = files.map { file ->
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(file.path, bounds)
        JpegPage(file.readBytes(), bounds.outWidth, bounds.outHeight)
    }

    /** Writing to shared folders needs a permission only before Android 10. */
    private fun withStorage(callback: Callback, work: () -> Any?) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            worker.reply(callback, work)
            return
        }
        Host.withPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) { granted ->
            if (granted) worker.reply(callback, work)
            else callback.fail(
                IOException(Language.text(android, R.string.storage_permission_denied))
            )
        }
    }

    private fun publish(fileName: String, mime: String, folder: String, write: (OutputStream) -> Unit) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            publishScoped(fileName, mime, folder, write)
            return
        }
        @Suppress("DEPRECATION")
        val directory = File(Environment.getExternalStoragePublicDirectory(folder), FOLDER)
        directory.mkdirs()
        val file = File(directory, fileName)
        file.outputStream().use(write)
        MediaScannerConnection.scanFile(android, arrayOf(file.path), arrayOf(mime), null)
    }

    @RequiresApi(Build.VERSION_CODES.Q)
    private fun publishScoped(fileName: String, mime: String, folder: String, write: (OutputStream) -> Unit) {
        val collection: Uri = if (folder == Environment.DIRECTORY_PICTURES) {
            MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
        } else {
            MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
        }
        val values = ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, fileName)
            put(MediaStore.MediaColumns.MIME_TYPE, mime)
            put(MediaStore.MediaColumns.RELATIVE_PATH, "$folder/$FOLDER")
        }
        val resolver = android.contentResolver
        val uri = resolver.insert(collection, values)
            ?: throw IOException(Language.text(android, R.string.cannot_create_file, fileName))
        try {
            val out = resolver.openOutputStream(uri)
                ?: throw IOException(Language.text(android, R.string.cannot_open_file, fileName))
            out.use(write)
        } catch (error: Throwable) {
            resolver.delete(uri, null, null)
            throw error
        }
    }

    /** File names cannot hold a colon, so the time reads 12.15AM there. */
    private fun safe(name: String) = name.replace(':', '.').replace(Regex("[\\\\/*?\"<>|]"), "-").trim()
        .ifEmpty { Language.text(android, R.string.scan_fallback) }

    private companion object {
        const val FOLDER = "NyxScanner"
        val worker = Executors.newSingleThreadExecutor()
    }
}
