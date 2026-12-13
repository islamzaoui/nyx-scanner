package dev.islamzaoui.nyxscanner.ui

import android.content.Context
import com.lynx.tasm.behavior.LynxContext
import com.lynx.tasm.behavior.LynxProp
import com.lynx.tasm.behavior.LynxPropsHolder
import com.lynx.tasm.behavior.ui.LynxUI
import dev.islamzaoui.nyxscanner.scan.Quad

// kapt does not see the holder annotations inherited from LynxUI, so repeat them here.
@LynxPropsHolder
class NyxWarpUI(context: LynxContext) : LynxUI<WarpView>(context) {
    private var source = ""
    private var quad = ""

    override fun createView(context: Context): WarpView = WarpView(context).apply {
        onFinish = { lynxContext.emit(sign, "finish") }
    }

    @LynxProp(name = "src")
    fun setSrc(value: String?) {
        source = value.orEmpty()
    }

    @LynxProp(name = "quad")
    fun setQuad(value: String?) {
        quad = value.orEmpty()
    }

    // Both props are set by the time this runs.
    override fun onPropsUpdated() {
        super.onPropsUpdated()
        mView.show(source, Quad.parse(quad))
    }
}
