package dev.islamzaoui.nyxscanner

import android.content.pm.PackageManager
import android.net.Uri
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import java.lang.ref.WeakReference

/** Lets native modules and elements use the things only an activity can do. */
object Host {
    private var activityRef = WeakReference<AppCompatActivity>(null)
    private var requestPermission: ((String, (Boolean) -> Unit) -> Unit)? = null
    private var pickImages: (((List<Uri>) -> Unit) -> Unit)? = null

    val activity: AppCompatActivity? get() = activityRef.get()

    /** Must be called from `onCreate`, before the activity is started. */
    fun attach(activity: AppCompatActivity) {
        activityRef = WeakReference(activity)

        val permissionCallbacks = mutableListOf<(Boolean) -> Unit>()
        val permission = activity.registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            permissionCallbacks.toList().also { permissionCallbacks.clear() }.forEach { it(granted) }
        }
        requestPermission = { name, callback ->
            permissionCallbacks += callback
            if (permissionCallbacks.size == 1) permission.launch(name)
        }

        var pickCallback: ((List<Uri>) -> Unit)? = null
        val picker = activity.registerForActivityResult(ActivityResultContracts.PickMultipleVisualMedia()) { uris ->
            pickCallback?.invoke(uris)
            pickCallback = null
        }
        pickImages = { callback ->
            pickCallback = callback
            picker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
        }
    }

    fun withPermission(name: String, callback: (Boolean) -> Unit) {
        val activity = activity ?: return callback(false)
        activity.runOnUiThread {
            if (ContextCompat.checkSelfPermission(activity, name) == PackageManager.PERMISSION_GRANTED) {
                callback(true)
            } else {
                requestPermission?.invoke(name, callback)
            }
        }
    }

    fun pickImages(callback: (List<Uri>) -> Unit) {
        val activity = activity ?: return callback(emptyList())
        activity.runOnUiThread { pickImages?.invoke(callback) }
    }
}
