package com.nyx.scanner.scan

import android.content.Context
import android.graphics.Bitmap
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.UUID

/**
 * Keeps everything in app-private storage:
 * `pages/<pageId>.jpg` holds originals and `docs/<docId>.json` the documents.
 */
class Store private constructor(context: Context) {
    private val pages = File(context.filesDir, "pages")
    private val docs = File(context.filesDir, "docs")
    val renderer = Renderer(File(context.cacheDir, "render"))

    fun addPage(bitmap: Bitmap, quad: FloatArray): Page {
        val id = UUID.randomUUID().toString()
        val file = File(pages, "$id.jpg")
        Images.saveJpeg(bitmap, file)
        return Page(id, file.path, quad, filter = "magic", rotation = 0)
    }

    /** Documents, newest first, each with a rendered thumbnail of its first page. */
    fun list(): JSONArray {
        val all = docs.listFiles { file -> file.extension == "json" }.orEmpty()
            .mapNotNull { runCatching { JSONObject(it.readText()) }.getOrNull() }
            .sortedByDescending { it.optLong("updatedAt") }
        return JSONArray(all.map { doc ->
            val items = doc.getJSONArray("pages")
            val thumbnail = runCatching {
                renderer.render(Page.fromJson(items.getJSONObject(0)), 320).path
            }.getOrDefault("")
            JSONObject()
                .put("id", doc.getString("id"))
                .put("name", doc.getString("name"))
                .put("updatedAt", doc.getLong("updatedAt"))
                .put("pageCount", items.length())
                .put("thumbnail", thumbnail)
        })
    }

    fun get(id: String): JSONObject = JSONObject(docFile(id).readText())

    fun save(doc: JSONObject): JSONObject {
        if (doc.optString("id").isEmpty()) doc.put("id", UUID.randomUUID().toString())
        doc.put("updatedAt", System.currentTimeMillis())
        docs.mkdirs()
        docFile(doc.getString("id")).writeText(doc.toString())
        return doc
    }

    fun rename(id: String, name: String): JSONObject = save(get(id).put("name", name))

    fun delete(id: String) {
        val items = get(id).getJSONArray("pages")
        docFile(id).delete()
        for (i in 0 until items.length()) File(items.getJSONObject(i).getString("original")).delete()
    }

    fun deleteOrphans(olderThan: Long) {
        val used = docs.listFiles().orEmpty()
            .joinToString { it.readText().replace("\\/", "/") }
        pages.listFiles().orEmpty()
            .filter { it.lastModified() < olderThan && !used.contains(it.name) }
            .forEach { it.delete() }
    }

    private fun docFile(id: String): File {
        require(id.matches(Regex("[A-Za-z0-9-]+"))) { "Bad document id" }
        return File(docs, "$id.json")
    }

    companion object {
        @Volatile private var instance: Store? = null

        fun of(context: Context): Store = instance ?: synchronized(this) {
            instance ?: Store(context.applicationContext).also { instance = it }
        }
    }
}
