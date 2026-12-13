package dev.islamzaoui.nyxscanner

import android.content.Context
import com.lynx.tasm.provider.AbsTemplateProvider
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.IOException
import java.util.concurrent.TimeUnit
import kotlin.concurrent.thread

/**
 * Loads Lynx bundles from the APK's assets, or from the dev server when given an HTTP URL.
 */
class AssetTemplateProvider(context: Context) : AbsTemplateProvider() {
    private val context = context.applicationContext

    override fun loadTemplate(url: String, callback: Callback) {
        thread {
            try {
                callback.onSuccess(if (url.startsWith("http")) fetch(url) else asset(url))
            } catch (error: IOException) {
                callback.onFailed(error.toString())
            }
        }
    }

    private fun fetch(url: String): ByteArray =
        http.newCall(Request.Builder().url(url).build()).execute().use { response ->
            if (!response.isSuccessful) throw IOException("HTTP ${response.code} for $url")
            response.body!!.bytes()
        }

    private fun asset(name: String): ByteArray = context.assets.open(name).use { it.readBytes() }

    private companion object {
        // Connecting fails fast without `adb reverse` or `bun dev`; the first compile can take a while.
        val http: OkHttpClient by lazy {
            OkHttpClient.Builder()
                .connectTimeout(2, TimeUnit.SECONDS)
                .readTimeout(60, TimeUnit.SECONDS)
                .build()
        }
    }
}
