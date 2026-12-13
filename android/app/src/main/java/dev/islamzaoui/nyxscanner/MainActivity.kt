package dev.islamzaoui.nyxscanner

import android.os.Build
import android.os.Bundle
import android.widget.FrameLayout
import androidx.activity.addCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import com.lynx.react.bridge.JavaOnlyArray
import com.lynx.tasm.LynxView
import com.lynx.tasm.LynxViewBuilder
import com.lynx.tasm.ThreadStrategyForRendering
import com.lynx.xelement.XElementBehaviors
import dev.islamzaoui.nyxscanner.ui.nyxBehaviors

class MainActivity : AppCompatActivity() {
    private lateinit var lynxView: LynxView

    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        Host.attach(this)
        val theme = Theme.load(this)
        Theme.apply(this, theme)

        lynxView = LynxViewBuilder()
            .setThreadStrategyForRendering(ThreadStrategyForRendering.ALL_ON_UI)
            .addBehaviors(XElementBehaviors().create())
            .addBehaviors(nyxBehaviors())
            .setTemplateProvider(AssetTemplateProvider(this))
            .build(this)
        // Android otherwise tints the whole focused LynxView, washing out every screen.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) lynxView.defaultFocusHighlightEnabled = false

        val root = FrameLayout(this)
        root.addView(lynxView, FrameLayout.LayoutParams(-1, -1))
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or
                    WindowInsetsCompat.Type.displayCutout() or
                    WindowInsetsCompat.Type.ime()
            )
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            WindowInsetsCompat.CONSUMED
        }
        setContentView(root)

        // The JS router owns navigation; it asks to leave the app from the home screen.
        onBackPressedDispatcher.addCallback(this) {
            lynxView.sendGlobalEvent("nyxBack", JavaOnlyArray())
        }

        // Read on the first frame, so a light theme does not flash dark at launch
        // and the first screen is already in the user's language and direction.
        lynxView.setGlobalProps(
            mapOf<String, Any>(
                "theme" to theme,
                "language" to Language.load(this),
                "locale" to Language.device(resources.configuration),
            ),
        )
        lynxView.renderTemplateUrl(BuildConfig.BUNDLE_URL, "")
    }

    override fun onStop() {
        super.onStop()
        Theme.syncIcon(this)
    }

    override fun onDestroy() {
        lynxView.destroy()
        super.onDestroy()
    }
}
