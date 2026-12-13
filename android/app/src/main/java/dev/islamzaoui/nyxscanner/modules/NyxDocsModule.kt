package dev.islamzaoui.nyxscanner.modules

import android.content.Context
import com.lynx.jsbridge.LynxMethod
import com.lynx.jsbridge.LynxModule
import com.lynx.react.bridge.Callback
import dev.islamzaoui.nyxscanner.Host
import dev.islamzaoui.nyxscanner.scan.Store
import org.json.JSONObject
import java.util.concurrent.Executors

class NyxDocsModule(context: Context) : LynxModule(context) {
    private val store = Store.of(androidContext(context))

    @LynxMethod
    fun list(callback: Callback) = worker.reply(callback) { store.list() }

    @LynxMethod
    fun get(id: String, callback: Callback) = worker.reply(callback) { store.get(id) }

    @LynxMethod
    fun save(doc: String, callback: Callback) = worker.reply(callback) { store.save(JSONObject(doc)) }

    @LynxMethod
    fun rename(id: String, name: String, callback: Callback) =
        worker.reply(callback) { store.rename(id, name) }

    @LynxMethod
    fun remove(id: String, callback: Callback) = worker.reply(callback) { store.delete(id) }

    /** Leaves the app, for the back button on the home screen. */
    @LynxMethod
    fun exit() {
        Host.activity?.let { it.runOnUiThread { it.moveTaskToBack(true) } }
    }

    private companion object {
        val worker = Executors.newSingleThreadExecutor()
    }
}
