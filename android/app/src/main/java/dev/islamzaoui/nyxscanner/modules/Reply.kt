package dev.islamzaoui.nyxscanner.modules

import android.content.Context
import android.util.Log
import com.lynx.react.bridge.Callback
import com.lynx.tasm.behavior.LynxContext
import org.json.JSONObject
import java.util.concurrent.Executor

/** Modules receive the Lynx context; this is the Android one behind it. */
fun androidContext(context: Context): Context = (context as? LynxContext)?.context ?: context

/** Answers `{"data": ...}` or `{"error": "..."}` as a JSON string. */
fun Callback.succeed(data: Any?) {
    invoke(JSONObject().put("data", data ?: JSONObject.NULL).toString())
}

fun Callback.fail(error: Throwable) {
    Log.e("NyxScanner", "Native call failed", error)
    invoke(JSONObject().put("error", error.message ?: error.javaClass.simpleName).toString())
}

fun Executor.reply(callback: Callback, work: () -> Any?) {
    execute {
        try {
            callback.succeed(work())
        } catch (error: Throwable) {
            callback.fail(error)
        }
    }
}
