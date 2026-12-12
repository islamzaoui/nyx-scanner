package com.nyx.scanner

import android.content.Context
import com.lynx.tasm.provider.AbsTemplateProvider
import java.io.IOException
import kotlin.concurrent.thread

/** Loads Lynx bundles from the APK's assets. */
class AssetTemplateProvider(context: Context) : AbsTemplateProvider() {
    private val context = context.applicationContext

    override fun loadTemplate(url: String, callback: Callback) {
        thread {
            try {
                callback.onSuccess(context.assets.open(url).use { it.readBytes() })
            } catch (error: IOException) {
                callback.onFailed(error.toString())
            }
        }
    }
}
