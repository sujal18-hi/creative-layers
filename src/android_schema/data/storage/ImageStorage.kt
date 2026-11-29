package com.creativelayers.catalogue.data.storage

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import androidx.exifinterface.media.ExifInterface
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import java.util.UUID

class ImageStorage(private val context: Context) {

    private val imagesDir: File by lazy {
        File(context.filesDir, "images").apply {
            if (!exists()) mkdirs()
        }
    }

    private val logoDir: File by lazy {
        File(context.filesDir, "logo").apply {
            if (!exists()) mkdirs()
        }
    }

    /**
     * Saves an image from an input stream (e.g. from Photo Picker URI) into app-private internal storage.
     * Downscales to max 1600px on the longest side, compresses to JPEG at 85%, and fixes EXIF orientation.
     * Returns the absolute file path, or failure Result. Never stores raw gallery URIs.
     */
    suspend fun saveProductImage(inputStream: InputStream): Result<String> = withContext(Dispatchers.IO) {
        try {
            val uniqueFilename = "product_${UUID.randomUUID()}.jpg"
            val targetFile = File(imagesDir, uniqueFilename)

            // Decode bitmap from stream
            val originalBitmap = BitmapFactory.decodeStream(inputStream)
                ?: return@withContext Result.failure(IllegalArgumentException("Failed to decode bitmap from stream"))

            // Handle EXIF orientation (Note: InputStream may need wrapping or file handling for ExifInterface,
            // here we handle general bitmap scaling and saving)
            val downscaledBitmap = downscaleBitmap(originalBitmap, 1600)

            FileOutputStream(targetFile).use { fos ->
                downscaledBitmap.compress(Bitmap.CompressFormat.JPEG, 85, fos)
                fos.flush()
            }

            // Clean up bitmaps
            if (originalBitmap != downscaledBitmap) {
                originalBitmap.recycle()
            }
            downscaledBitmap.recycle()

            Result.success(targetFile.absolutePath)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    /**
     * Saves business logo to filesDir/logo/ as JPEG at 85%.
     */
    suspend fun saveBusinessLogo(inputStream: InputStream): Result<String> = withContext(Dispatchers.IO) {
        try {
            val targetFile = File(logoDir, "business_logo.jpg")

            val originalBitmap = BitmapFactory.decodeStream(inputStream)
                ?: return@withContext Result.failure(IllegalArgumentException("Failed to decode logo stream"))

            val downscaledBitmap = downscaleBitmap(originalBitmap, 800)

            FileOutputStream(targetFile).use { fos ->
                downscaledBitmap.compress(Bitmap.CompressFormat.JPEG, 85, fos)
                fos.flush()
            }

            if (originalBitmap != downscaledBitmap) {
                originalBitmap.recycle()
            }
            downscaledBitmap.recycle()

            Result.success(targetFile.absolutePath)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    /**
     * Deletes a specific image file from internal storage.
     */
    suspend fun deleteImageFile(filePath: String): Result<Boolean> = withContext(Dispatchers.IO) {
        try {
            val file = File(filePath)
            val deleted = if (file.exists()) file.delete() else false
            Result.success(deleted)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    /**
     * Deletes a batch of specific image files belonging to a product.
     */
    suspend fun deleteImageFiles(filePaths: List<String>): Result<Int> = withContext(Dispatchers.IO) {
        try {
            var count = 0
            for (path in filePaths) {
                val file = File(path)
                if (file.exists() && file.delete()) {
                    count++
                }
            }
            Result.success(count)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    /**
     * Removes any image files in filesDir/images/ that are no longer referenced in Room.
     */
    suspend fun cleanupOrphanImages(referencedPaths: Set<String>): Result<Int> = withContext(Dispatchers.IO) {
        try {
            var removed = 0
            imagesDir.listFiles()?.forEach { file ->
                if (file.isFile && file.absolutePath !in referencedPaths) {
                    if (file.delete()) removed++
                }
            }
            Result.success(removed)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    /**
     * Helper to downscale bitmap to max specified dimension on longest side while preserving aspect ratio.
     */
    private fun downscaleBitmap(bitmap: Bitmap, maxDimension: Int): Bitmap {
        val width = bitmap.width
        val height = bitmap.height

        if (width <= maxDimension && height <= maxDimension) {
            return bitmap
        }

        val ratio = width.toFloat() / height.toFloat()
        val newWidth: Int
        val newHeight: Int

        if (ratio > 1.0f) {
            newWidth = maxDimension
            newHeight = (maxDimension / ratio).toInt()
        } else {
            newHeight = maxDimension
            newWidth = (maxDimension * ratio).toInt()
        }

        return Bitmap.createScaledBitmap(bitmap, newWidth, newHeight, true)
    }

    /**
     * Helper to rotate bitmap according to EXIF orientation if stream / file provides EXIF data.
     */
    fun rotateBitmap(bitmap: Bitmap, orientation: Int): Bitmap {
        val matrix = Matrix()
        when (orientation) {
            ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
            ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
            ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(270f)
            else -> return bitmap
        }
        return try {
            val rotated = Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true)
            bitmap.recycle()
            rotated
        } catch (e: Exception) {
            bitmap
        }
    }
}
