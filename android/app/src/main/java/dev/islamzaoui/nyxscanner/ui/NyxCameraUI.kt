package dev.islamzaoui.nyxscanner.ui

import android.content.Context
import android.util.Log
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
import dev.islamzaoui.nyxscanner.Language
import dev.islamzaoui.nyxscanner.R

// kapt does not see the holder annotations inherited from LynxUI, so repeat them here.
@LynxPropsHolder
@LynxUIMethodsHolder
class NyxCameraUI(context: LynxContext) : LynxUI<CameraView>(context) {
    override fun createView(context: Context): CameraView = CameraView(context).apply {
        onDetect = { found -> lynxContext.emit(sign, "detect", mapOf("found" to found)) }
        onError = { message -> lynxContext.emit(sign, "error", mapOf("message" to message)) }
    }

    @LynxProp(name = "flash")
    fun setFlash(value: String?) {
        mView.flashMode = if (value == "auto" || value == "on" || value == "torch") value else "off"
    }

    @LynxUIMethod
    fun takePhoto(params: ReadableMap?, callback: Callback) {
        mView.takePhoto { result ->
            result.fold(
                onSuccess = {
                    val data = JavaOnlyMap()
                    data.putString("page", it.toJson().toString())
                    callback.invoke(LynxUIMethodConstants.SUCCESS, data)
                },
                // The page shows this verbatim, so it is translated here rather
                // than passing CameraX's English message through.
                onFailure = {
                    Log.e("NyxScanner", "Capture failed", it)
                    callback.invoke(
                        LynxUIMethodConstants.UNKNOWN,
                        Language.text(mView.context, R.string.capture_failed)
                    )
                }
            )
        }
    }
}
