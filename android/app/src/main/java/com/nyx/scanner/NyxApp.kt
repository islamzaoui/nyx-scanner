package com.nyx.scanner

import android.app.Application
import com.facebook.drawee.backends.pipeline.Fresco
import com.lynx.service.http.LynxHttpService
import com.lynx.service.image.LynxImageService
import com.lynx.service.log.LynxLogService
import com.lynx.tasm.LynxEnv
import com.lynx.tasm.service.LynxServiceCenter

class NyxApp : Application() {
    override fun onCreate() {
        super.onCreate()

        // The image service renders <image> through Fresco.
        Fresco.initialize(this)
        LynxServiceCenter.inst().registerService(LynxImageService.getInstance())
        LynxServiceCenter.inst().registerService(LynxHttpService)
        LynxServiceCenter.inst().registerService(LynxLogService)
        LynxLogService.switchLogToSystem(true)
        DevTool.beforeInit()

        LynxEnv.inst().init(this, null, null, null)
        DevTool.afterInit()
    }
}
