package dev.islamzaoui.nyxscanner.ui

import android.content.Context
import com.lynx.tasm.behavior.LynxContext
import com.lynx.tasm.behavior.LynxProp
import com.lynx.tasm.behavior.LynxPropsHolder
import com.lynx.tasm.behavior.ui.LynxUI

// kapt does not see the holder annotation inherited from LynxUI, so repeat it here.
@LynxPropsHolder
class NyxZoomUI(context: LynxContext) : LynxUI<ZoomView>(context) {
    override fun createView(context: Context) = ZoomView(context)

    @LynxProp(name = "src")
    fun setSrc(value: String?) {
        mView.source = value.orEmpty()
    }
}
