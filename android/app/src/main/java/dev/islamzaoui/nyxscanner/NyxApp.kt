package dev.islamzaoui.nyxscanner

import android.app.Application
import com.facebook.drawee.backends.pipeline.Fresco
import com.lynx.service.http.LynxHttpService
import com.lynx.service.image.LynxImageService
import com.lynx.service.log.LynxLogService
import com.lynx.tasm.LynxEnv
import com.lynx.tasm.service.LynxServiceCenter
import dev.islamzaoui.nyxscanner.modules.NyxDocsModule
import dev.islamzaoui.nyxscanner.modules.NyxExportModule
import dev.islamzaoui.nyxscanner.modules.NyxImageModule
import dev.islamzaoui.nyxscanner.modules.NyxSystemModule
import dev.islamzaoui.nyxscanner.scan.Store
import org.opencv.android.OpenCVLoader
import kotlin.concurrent.thread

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

        check(OpenCVLoader.initLocal()) { "OpenCV failed to load" }
        LynxEnv.inst().registerModule("NyxDocs", NyxDocsModule::class.java)
        LynxEnv.inst().registerModule("NyxImage", NyxImageModule::class.java)
        LynxEnv.inst().registerModule("NyxExport", NyxExportModule::class.java)
        LynxEnv.inst().registerModule("NyxSystem", NyxSystemModule::class.java)

        // Captured pages of abandoned scans are not referenced by any document.
        val store = Store.of(this)
        val startedAt = System.currentTimeMillis()
        thread { store.deleteOrphans(olderThan = startedAt) }
    }
}
