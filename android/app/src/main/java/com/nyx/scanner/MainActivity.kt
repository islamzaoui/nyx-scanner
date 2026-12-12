package com.nyx.scanner

import android.os.Bundle
import androidx.appcompat.app.AppCompatActivity
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import com.lynx.tasm.LynxView
import com.lynx.tasm.LynxViewBuilder
import com.lynx.tasm.ThreadStrategyForRendering
import com.lynx.xelement.XElementBehaviors

class MainActivity : AppCompatActivity() {
    private lateinit var lynxView: LynxView

    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)

        lynxView = LynxViewBuilder()
            .setThreadStrategyForRendering(ThreadStrategyForRendering.ALL_ON_UI)
            .addBehaviors(XElementBehaviors().create())
            .setTemplateProvider(AssetTemplateProvider(this))
            .build(this)
        setContentView(lynxView)
        lynxView.renderTemplateUrl("main.lynx.bundle", "")
    }

    override fun onDestroy() {
        lynxView.destroy()
        super.onDestroy()
    }
}
