package dev.islamzaoui.nyxscanner

import com.lynx.service.devtool.LynxDevToolService
import com.lynx.tasm.LynxEnv
import com.lynx.tasm.service.LynxServiceCenter

/** DevTool, for `agent-lynx`, in the dev and debug builds. */
object DevTool {
    fun beforeInit() {
        LynxServiceCenter.inst().registerService(LynxDevToolService.INSTANCE)
        LynxEnv.inst().prepareDevToolForDevelopmentBeforeInit()
    }

    fun afterInit() {
        LynxEnv.inst().enableLynxDebug(true)
        LynxEnv.inst().enableDevtool(true)
        LynxEnv.inst().enableLogBox(true)
    }
}
