package dev.islamzaoui.nyxscanner.modules

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.util.Log
import com.lynx.jsbridge.LynxMethod
import com.lynx.jsbridge.LynxModule
import dev.islamzaoui.nyxscanner.Host
import dev.islamzaoui.nyxscanner.Language
import dev.islamzaoui.nyxscanner.Theme

class NyxSystemModule(context: Context) : LynxModule(context) {
    private val android = androidContext(context)

    /** Opens a web link in the browser. */
    @LynxMethod
    fun openUrl(url: String) {
        val activity = Host.activity ?: return
        activity.runOnUiThread {
            try {
                activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
            } catch (error: ActivityNotFoundException) {
                Log.e("NyxScanner", "No app opens $url", error)
            }
        }
    }

    /** Saves the theme and repaints the system bars; the page restyles itself. */
    @LynxMethod
    fun setTheme(theme: String) {
        Theme.save(android, theme)
        val activity = Host.activity ?: return
        activity.runOnUiThread { Theme.apply(activity, theme) }
    }

    /** Saves the language choice for the next launch; the page has already switched. */
    @LynxMethod
    fun setLanguage(setting: String) {
        Language.save(android, setting)
    }
}
