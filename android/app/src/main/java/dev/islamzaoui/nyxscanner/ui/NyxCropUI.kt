package dev.islamzaoui.nyxscanner.ui

import android.content.Context
import com.lynx.react.bridge.Callback
import com.lynx.react.bridge.JavaOnlyMap
import com.lynx.react.bridge.ReadableMap
import com.lynx.tasm.behavior.LynxContext
import com.lynx.tasm.behavior.LynxProp
import com.lynx.tasm.behavior.LynxUIMethod
import com.lynx.tasm.behavior.LynxUIMethodConstants
import com.lynx.tasm.behavior.LynxPropsHolder
import com.lynx.tasm.behavior.LynxUIMethodsHolder
import com.lynx.tasm.behavior.ui.LynxUI
import dev.islamzaoui.nyxscanner.scan.Quad

// kapt does not see the holder annotations inherited from LynxUI, so repeat them here.
@LynxPropsHolder
@LynxUIMethodsHolder
class NyxCropUI(context: LynxContext) : LynxUI<CropView>(context) {
    override fun createView(context: Context) = CropView(context)

    @LynxProp(name = "src")
    fun setSrc(value: String?) {
        mView.source = value.orEmpty()
    }

    /** Eight comma-separated numbers. */
    @LynxProp(name = "quad")
    fun setQuad(value: String?) {
        mView.quad = Quad.parse(value.orEmpty())
    }

    @LynxUIMethod
    fun getQuad(params: ReadableMap?, callback: Callback) {
        val data = JavaOnlyMap()
        data.putString("quad", mView.quad.joinToString(","))
        callback.invoke(LynxUIMethodConstants.SUCCESS, data)
    }

    @LynxUIMethod
    fun selectAll(params: ReadableMap?, callback: Callback) {
        mView.quad = Quad.FULL.copyOf()
        callback.invoke(LynxUIMethodConstants.SUCCESS)
    }
}
