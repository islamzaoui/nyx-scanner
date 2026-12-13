package dev.islamzaoui.nyxscanner

import android.content.Context
import android.content.res.Configuration
import android.os.LocaleList
import androidx.annotation.StringRes
import java.util.Locale

/** The UI language, chosen in the sidebar and kept across launches; the page translates itself. */
object Language {
    const val SYSTEM = "system"

    private const val PREFS = "settings"
    private const val KEY = "language"

    /** "system", or a language code the page supports. */
    fun load(context: Context): String =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, SYSTEM) ?: SYSTEM

    fun save(context: Context, setting: String) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, setting).apply()
    }

    /** The device's preferred locale as a BCP 47 tag, such as `fr-FR`. */
    fun device(configuration: Configuration): String = configuration.locales[0].toLanguageTag()

    /**
     * A string resource in the chosen language, for the few messages native
     * shows through the page. "system" keeps the device's own resources.
     */
    fun text(context: Context, @StringRes resource: Int, vararg args: Any): String {
        val setting = load(context)
        if (setting == SYSTEM) return context.getString(resource, *args)
        val configuration = Configuration(context.resources.configuration)
        configuration.setLocales(LocaleList(Locale.forLanguageTag(setting)))
        return context.createConfigurationContext(configuration).getString(resource, *args)
    }
}
