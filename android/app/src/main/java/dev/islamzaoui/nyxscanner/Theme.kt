package dev.islamzaoui.nyxscanner

import android.app.Activity
import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Color
import androidx.core.view.WindowCompat

/** The light or dark palette, chosen in the sidebar and kept across launches. */
object Theme {
    const val DARK = "dark"
    const val LIGHT = "light"

    private const val PREFS = "settings"
    private const val KEY = "theme"

    fun load(context: Context): String =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, DARK) ?: DARK

    fun save(context: Context, theme: String) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, theme).apply()
    }

    /** `--bg` in src/styles/app.css, for the window behind the Lynx view. */
    fun background(theme: String): Int = Color.parseColor(if (theme == LIGHT) "#F4F4FB" else "#08082A")

    /** Paints the window and system bars, and picks bar icons that read on them. Call on the UI thread. */
    @Suppress("DEPRECATION")
    fun apply(activity: Activity, theme: String) {
        val color = background(theme)
        val window = activity.window
        window.decorView.setBackgroundColor(color)
        window.statusBarColor = color
        window.navigationBarColor = color
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = theme == LIGHT
            isAppearanceLightNavigationBars = theme == LIGHT
        }
    }

    /**
     * Shows the launcher icon for the saved theme by enabling its
     * `activity-alias` and disabling the other. Call once the activity has
     * stopped: some launchers close an app whose launcher entry changes
     * while it is on screen. A no-op when the right one is already enabled.
     */
    fun syncIcon(context: Context) {
        val light = load(context) == LIGHT
        val packages = context.packageManager
        val show = alias(context, if (light) "LauncherLight" else "LauncherDark")
        val hide = alias(context, if (light) "LauncherDark" else "LauncherLight")
        if (packages.getComponentEnabledSetting(show) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED &&
            packages.getComponentEnabledSetting(hide) == PackageManager.COMPONENT_ENABLED_STATE_DISABLED
        ) {
            return
        }
        // Enable first, so there is never a moment with no launcher entry.
        packages.setComponentEnabledSetting(
            show,
            PackageManager.COMPONENT_ENABLED_STATE_ENABLED,
            PackageManager.DONT_KILL_APP,
        )
        packages.setComponentEnabledSetting(
            hide,
            PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
            PackageManager.DONT_KILL_APP,
        )
    }

    /** Aliases live in this package; the app id (with its .debug suffix) owns them. */
    private fun alias(context: Context, name: String) =
        ComponentName(context, "${Theme::class.java.name.substringBeforeLast('.')}.$name")
}
