package dev.islamzaoui.nyxscanner.ui

import com.lynx.tasm.behavior.Behavior
import com.lynx.tasm.behavior.LynxContext
import com.lynx.tasm.event.LynxDetailEvent

fun nyxBehaviors(): List<Behavior> = listOf(
    object : Behavior("nyx-camera") {
        override fun createUI(context: LynxContext) = NyxCameraUI(context)
    },
    object : Behavior("nyx-crop") {
        override fun createUI(context: LynxContext) = NyxCropUI(context)
    },
    object : Behavior("nyx-warp") {
        override fun createUI(context: LynxContext) = NyxWarpUI(context)
    },
    object : Behavior("nyx-zoom") {
        override fun createUI(context: LynxContext) = NyxZoomUI(context)
    }
)

fun LynxContext.emit(sign: Int, name: String, detail: Map<String, Any> = emptyMap()) {
    val event = LynxDetailEvent(sign, name)
    detail.forEach { (key, value) -> event.addDetail(key, value) }
    eventEmitter.sendCustomEvent(event)
}
