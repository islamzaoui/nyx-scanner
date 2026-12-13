package dev.islamzaoui.nyxscanner

import android.content.Context
import android.content.res.Configuration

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
}
