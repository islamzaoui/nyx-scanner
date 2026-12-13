package dev.islamzaoui.nyxscanner.scan

import android.content.ContentResolver
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import androidx.exifinterface.media.ExifInterface
import java.io.File
import java.io.IOException
import kotlin.math.max

object Images {
    /** Long side of stored originals and exports. */
    const val MAX_SIDE = 3000

    /** Decodes a file no smaller than needed for `maxSide`, then scales it down to it. */
    fun load(path: String, maxSide: Int): Bitmap {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(path, bounds)
        val options = BitmapFactory.Options().apply {
            inSampleSize = sampleSize(max(bounds.outWidth, bounds.outHeight), maxSide)
        }
        val bitmap = BitmapFactory.decodeFile(path, options) ?: throw IOException("Cannot read $path")
        return fit(bitmap, maxSide)
    }

    /** Decodes a picked photo upright. */
    fun load(resolver: ContentResolver, uri: Uri, maxSide: Int): Bitmap {
        fun open() = resolver.openInputStream(uri) ?: throw IOException("Cannot open $uri")

        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        open().use { BitmapFactory.decodeStream(it, null, bounds) }
        val options = BitmapFactory.Options().apply {
            inSampleSize = sampleSize(max(bounds.outWidth, bounds.outHeight), maxSide)
        }
        val bitmap = open().use { BitmapFactory.decodeStream(it, null, options) }
            ?: throw IOException("Cannot decode $uri")

        val matrix = Matrix()
        open().use {
            val exif = ExifInterface(it)
            if (exif.isFlipped) matrix.postScale(-1f, 1f)
            matrix.postRotate(exif.rotationDegrees.toFloat())
        }
        val upright = Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
        return fit(upright, maxSide)
    }

    fun fit(bitmap: Bitmap, maxSide: Int): Bitmap {
        val scale = maxSide.toFloat() / max(bitmap.width, bitmap.height)
        if (scale >= 1) return bitmap
        return Bitmap.createScaledBitmap(
            bitmap,
            max(1, (bitmap.width * scale).toInt()),
            max(1, (bitmap.height * scale).toInt()),
            true
        )
    }

    /** Writes through a temporary file so readers never see a partial image. */
    fun saveJpeg(bitmap: Bitmap, file: File, quality: Int = 92) {
        file.parentFile?.mkdirs()
        val partial = File(file.path + ".${Thread.currentThread().id}.part")
        partial.outputStream().use { bitmap.compress(Bitmap.CompressFormat.JPEG, quality, it) }
        if (!partial.renameTo(file)) throw IOException("Cannot write $file")
    }

    private fun sampleSize(side: Int, maxSide: Int): Int {
        var sample = 1
        while (side / (sample * 2) >= maxSide) sample *= 2
        return sample
    }
}
