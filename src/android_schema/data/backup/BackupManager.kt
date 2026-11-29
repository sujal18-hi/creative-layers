package com.creativelayers.catalogue.data.backup

import android.content.ClipData
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.database.sqlite.SQLiteDatabase
import android.net.Uri
import android.os.Build
import androidx.core.content.FileProvider
import com.creativelayers.catalogue.data.db.AppDatabase
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.BufferedInputStream
import java.io.BufferedOutputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

data class BackupManifest(
    val appId: String,
    val appVersion: String,
    val schemaVersion: Int,
    val createdAtIso: String,
    val productsCount: Int,
    val categoriesCount: Int,
    val imagesCount: Int,
    val orderNotesCount: Int,
    val hasLogo: Boolean
)

data class BackupInspectionResult(
    val manifest: BackupManifest,
    val stagingDir: File
)

data class BackupCreationResult(
    val localShareFile: File,
    val contentUri: Uri,
    val manifest: BackupManifest
)

object BackupManager {

    private const val APP_ID = "com.creativelayers.catalogue"
    private const val MANIFEST_ENTRY = "manifest.json"
    private const val DB_ENTRY = "database/${AppDatabase.DB_NAME}"
    private const val IMAGES_PREFIX = "images/"
    private const val LOGO_PREFIX = "logo/"

    /**
     * Checkpoints and closes Room, packs DB + images + logo + manifest.json into a ZIP,
     * writes to user-chosen SAF destination URI (if provided) and keeps a FileProvider-backed copy for sharing.
     */
    suspend fun createBackupZip(
        context: Context,
        safDestinationUri: Uri? = null
    ): Result<BackupCreationResult> = withContext(Dispatchers.IO) {
        try {
            val dbFile = context.getDatabasePath(AppDatabase.DB_NAME)
            if (!dbFile.exists()) {
                return@withContext Result.failure(IllegalStateException("Database file not found."))
            }

            // 1. Checkpoint WAL & close Room so DB file is self-contained and consistent
            AppDatabase.checkpointAndClose()

            val manifest = buildManifest(context, dbFile)

            val backupDir = File(context.filesDir, "backups").apply { if (!exists()) mkdirs() }
            // Keep only the latest local share archive to avoid storage bloat
            backupDir.listFiles()?.forEach { it.delete() }

            val timestamp = SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(Date())
            val zipFile = File(backupDir, "CreativeLayers_Backup_$timestamp.zip")

            ZipOutputStream(BufferedOutputStream(FileOutputStream(zipFile))).use { zos ->
                // manifest.json
                val manifestJson = serializeManifest(manifest).toByteArray(Charsets.UTF_8)
                zos.putNextEntry(ZipEntry(MANIFEST_ENTRY))
                zos.write(manifestJson)
                zos.closeEntry()

                // database file
                addFileToZip(zos, dbFile, DB_ENTRY)

                // all product images from filesDir/images/
                val imagesDir = File(context.filesDir, "images")
                imagesDir.listFiles()?.filter { it.isFile }?.forEach { img ->
                    addFileToZip(zos, img, "$IMAGES_PREFIX${img.name}")
                }

                // business logo from filesDir/logo/
                val logoDir = File(context.filesDir, "logo")
                logoDir.listFiles()?.filter { it.isFile }?.forEach { logo ->
                    addFileToZip(zos, logo, "$LOGO_PREFIX${logo.name}")
                }
            }

            // Copy to user-selected SAF URI if provided
            if (safDestinationUri != null) {
                context.contentResolver.openOutputStream(safDestinationUri)?.use { out ->
                    FileInputStream(zipFile).use { input ->
                        input.copyTo(out)
                        out.flush()
                    }
                } ?: return@withContext Result.failure(
                    IllegalStateException("Unable to write to the selected destination.")
                )
            }

            val contentUri = FileProvider.getUriForFile(
                context,
                "${context.packageName}.fileprovider",
                zipFile
            )

            Result.success(
                BackupCreationResult(
                    localShareFile = zipFile,
                    contentUri = contentUri,
                    manifest = manifest
                )
            )
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    /**
     * Unpacks a user-selected backup ZIP into a staging folder and validates:
     * - Zip Slip path safety
     * - Presence and JSON validity of manifest.json
     * - Matching appId & compatible Room schemaVersion
     * - Presence and SQLite magic header of database/creative_layers_catalogue.db
     */
    suspend fun inspectBackupZip(
        context: Context,
        sourceZipUri: Uri
    ): Result<BackupInspectionResult> = withContext(Dispatchers.IO) {
        val stagingDir = File(context.cacheDir, "restore_staging_${System.currentTimeMillis()}")
        try {
            if (!stagingDir.mkdirs() && !stagingDir.exists()) {
                return@withContext Result.failure(IllegalStateException("Could not prepare staging directory."))
            }

            val stagingCanonical = stagingDir.canonicalPath + File.separator
            var entryCount = 0

            context.contentResolver.openInputStream(sourceZipUri)?.use { rawIn ->
                ZipInputStream(BufferedInputStream(rawIn)).use { zis ->
                    var entry = zis.nextEntry
                    while (entry != null) {
                        entryCount++
                        val outFile = File(stagingDir, entry.name)
                        // Prevent Zip Slip vulnerability
                        if (!outFile.canonicalPath.startsWith(stagingCanonical)) {
                            throw SecurityException("Unsafe file path inside archive: ${entry.name}")
                        }
                        if (entry.isDirectory) {
                            outFile.mkdirs()
                        } else {
                            outFile.parentFile?.mkdirs()
                            FileOutputStream(outFile).use { fos ->
                                zis.copyTo(fos)
                            }
                        }
                        zis.closeEntry()
                        entry = zis.nextEntry
                    }
                }
            } ?: return@withContext Result.failure(IllegalArgumentException("Unable to read the selected file."))

            if (entryCount == 0) {
                stagingDir.deleteRecursively()
                return@withContext Result.failure(
                    IllegalArgumentException("The selected file is empty or not a valid ZIP archive.")
                )
            }

            val manifestFile = File(stagingDir, MANIFEST_ENTRY)
            if (!manifestFile.exists()) {
                stagingDir.deleteRecursively()
                return@withContext Result.failure(
                    IllegalArgumentException("Missing manifest.json. This is not a Creative Layers backup file.")
                )
            }

            val manifest = parseAndValidateManifest(manifestFile.readText(Charsets.UTF_8))

            val dbStagingFile = File(stagingDir, DB_ENTRY)
            if (!dbStagingFile.exists() || !hasValidSqliteHeader(dbStagingFile)) {
                stagingDir.deleteRecursively()
                return@withContext Result.failure(
                    IllegalArgumentException("Backup database is missing or corrupted.")
                )
            }

            Result.success(BackupInspectionResult(manifest = manifest, stagingDir = stagingDir))
        } catch (e: Exception) {
            stagingDir.deleteRecursively()
            Result.failure(
                IllegalArgumentException(
                    e.localizedMessage ?: "Corrupt or invalid backup file selected."
                )
            )
        }
    }

    /**
     * Replaces current database and private storage files from validated staging directory,
     * rewrites any absolute image/logo paths in the restored DB so they match the live filesDir,
     * and cleans up staging files.
     */
    suspend fun applyRestore(
        context: Context,
        inspection: BackupInspectionResult
    ): Result<Unit> = withContext(Dispatchers.IO) {
        try {
            val stagingDir = inspection.stagingDir
            val stagedDb = File(stagingDir, DB_ENTRY)
            if (!stagedDb.exists() || !hasValidSqliteHeader(stagedDb)) {
                return@withContext Result.failure(IllegalStateException("Staged backup database is invalid."))
            }

            // 1. Close live Room database cleanly
            AppDatabase.checkpointAndClose()

            // 2. Replace database file & remove stale WAL/SHM journals
            val targetDb = context.getDatabasePath(AppDatabase.DB_NAME)
            targetDb.parentFile?.mkdirs()
            File("${targetDb.absolutePath}-wal").delete()
            File("${targetDb.absolutePath}-shm").delete()
            stagedDb.copyTo(targetDb, overwrite = true)

            // 3. Replace product images directory
            val liveImagesDir = File(context.filesDir, "images")
            if (liveImagesDir.exists()) liveImagesDir.deleteRecursively()
            liveImagesDir.mkdirs()

            val stagedImagesDir = File(stagingDir, "images")
            if (stagedImagesDir.exists()) {
                stagedImagesDir.listFiles()?.filter { it.isFile }?.forEach { file ->
                    file.copyTo(File(liveImagesDir, file.name), overwrite = true)
                }
            }

            // 4. Replace business logo directory
            val liveLogoDir = File(context.filesDir, "logo")
            if (liveLogoDir.exists()) liveLogoDir.deleteRecursively()
            liveLogoDir.mkdirs()

            val stagedLogoDir = File(stagingDir, "logo")
            if (stagedLogoDir.exists()) {
                stagedLogoDir.listFiles()?.filter { it.isFile }?.forEach { file ->
                    file.copyTo(File(liveLogoDir, file.name), overwrite = true)
                }
            }

            // 5. Rewrite DB file paths so every ProductImage.filePath and BusinessProfile.logoPath
            //    matches this device/app's current filesDir path.
            repairRestoredDatabasePaths(targetDb, liveImagesDir, liveLogoDir)

            stagingDir.deleteRecursively()
            Result.success(Unit)
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    private fun repairRestoredDatabasePaths(
        dbFile: File,
        liveImagesDir: File,
        liveLogoDir: File
    ) {
        val db = SQLiteDatabase.openDatabase(dbFile.absolutePath, null, SQLiteDatabase.OPEN_READWRITE)
        try {
            db.beginTransaction()

            // Repair product_images.filePath
            db.rawQuery("SELECT id, filePath FROM product_images", null).use { cursor ->
                while (cursor.moveToNext()) {
                    val id = cursor.getLong(0)
                    val oldPath = cursor.getString(1) ?: continue
                    val fileName = File(oldPath).name
                    val newPath = File(liveImagesDir, fileName).absolutePath
                    if (newPath != oldPath) {
                        val cv = ContentValues().apply { put("filePath", newPath) }
                        db.update("product_images", cv, "id = ?", arrayOf(id.toString()))
                    }
                }
            }

            // Repair business_profile.logoPath
            db.rawQuery("SELECT id, logoPath FROM business_profile", null).use { cursor ->
                while (cursor.moveToNext()) {
                    val id = cursor.getLong(0)
                    val oldLogoPath = cursor.getString(1)
                    if (!oldLogoPath.isNullOrBlank()) {
                        val logoName = File(oldLogoPath).name
                        val candidate = File(liveLogoDir, logoName)
                        val newLogoPath = if (candidate.exists()) candidate.absolutePath else null
                        val cv = ContentValues().apply { put("logoPath", newLogoPath) }
                        db.update("business_profile", cv, "id = ?", arrayOf(id.toString()))
                    }
                }
            }

            // Upgrade legacy v1 backup databases that lack productNumber / app_counters
            var hasProductNumberCol = false
            db.rawQuery("PRAGMA table_info(`products`)", null).use { cols ->
                val nameIdx = cols.getColumnIndex("name")
                while (cols.moveToNext()) {
                    if (nameIdx >= 0 && cols.getString(nameIdx) == "productNumber") {
                        hasProductNumberCol = true
                        break
                    }
                }
            }
            if (!hasProductNumberCol) {
                db.execSQL(
                    """
                    CREATE TABLE IF NOT EXISTS `app_counters` (
                        `key` TEXT NOT NULL,
                        `lastUsedNumber` INTEGER NOT NULL,
                        PRIMARY KEY(`key`)
                    )
                    """.trimIndent()
                )
                db.execSQL("ALTER TABLE `products` ADD COLUMN `productNumber` INTEGER NOT NULL DEFAULT 0")
                var seq = 0
                db.rawQuery("SELECT id FROM `products` ORDER BY `createdAt` ASC, `id` ASC", null).use { c ->
                    while (c.moveToNext()) {
                        val pid = c.getLong(0)
                        seq += 1
                        val cv = ContentValues().apply { put("productNumber", seq) }
                        db.update("products", cv, "id = ?", arrayOf(pid.toString()))
                    }
                }
                db.execSQL("CREATE UNIQUE INDEX IF NOT EXISTS `index_products_productNumber` ON `products` (`productNumber`)")
                val counterCv = ContentValues().apply {
                    put("key", "product_number")
                    put("lastUsedNumber", seq)
                }
                db.insertWithOnConflict("app_counters", null, counterCv, SQLiteDatabase.CONFLICT_REPLACE)
                db.execSQL("PRAGMA user_version = ${AppDatabase.SCHEMA_VERSION}")
            }

            db.setTransactionSuccessful()
        } finally {
            if (db.inTransaction()) db.endTransaction()
            db.close()
        }
    }

    private fun buildManifest(context: Context, dbFile: File): BackupManifest {
        val appVersion = try {
            val pkgInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                context.packageManager.getPackageInfo(
                    context.packageName,
                    PackageManager.PackageInfoFlags.of(0)
                )
            } else {
                @Suppress("DEPRECATION")
                context.packageManager.getPackageInfo(context.packageName, 0)
            }
            pkgInfo.versionName ?: "1.0"
        } catch (_: Exception) {
            "1.0"
        }

        var productsCount = 0
        var categoriesCount = 0
        var imagesCount = 0
        var orderNotesCount = 0
        var hasLogo = false

        val sqlite = SQLiteDatabase.openDatabase(dbFile.absolutePath, null, SQLiteDatabase.OPEN_READONLY)
        try {
            productsCount = queryCount(sqlite, "SELECT COUNT(*) FROM products")
            categoriesCount = queryCount(sqlite, "SELECT COUNT(*) FROM categories")
            imagesCount = queryCount(sqlite, "SELECT COUNT(*) FROM product_images")
            orderNotesCount = queryCount(sqlite, "SELECT COUNT(*) FROM order_notes")
            sqlite.rawQuery("SELECT logoPath FROM business_profile LIMIT 1", null).use { c ->
                if (c.moveToFirst()) {
                    hasLogo = !c.getString(0).isNullOrBlank()
                }
            }
        } finally {
            sqlite.close()
        }

        val iso = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US).format(Date())
        return BackupManifest(
            appId = APP_ID,
            appVersion = appVersion,
            schemaVersion = AppDatabase.SCHEMA_VERSION,
            createdAtIso = iso,
            productsCount = productsCount,
            categoriesCount = categoriesCount,
            imagesCount = imagesCount,
            orderNotesCount = orderNotesCount,
            hasLogo = hasLogo
        )
    }

    private fun queryCount(db: SQLiteDatabase, sql: String): Int {
        return db.rawQuery(sql, null).use { c ->
            if (c.moveToFirst()) c.getInt(0) else 0
        }
    }

    private fun serializeManifest(manifest: BackupManifest): String {
        val counts = JSONObject().apply {
            put("products", manifest.productsCount)
            put("categories", manifest.categoriesCount)
            put("images", manifest.imagesCount)
            put("orderNotes", manifest.orderNotesCount)
            put("hasLogo", manifest.hasLogo)
        }
        return JSONObject().apply {
            put("appId", manifest.appId)
            put("appVersion", manifest.appVersion)
            put("schemaVersion", manifest.schemaVersion)
            put("createdAt", manifest.createdAtIso)
            put("counts", counts)
        }.toString(2)
    }

    private fun parseAndValidateManifest(rawJson: String): BackupManifest {
        val json = JSONObject(rawJson)
        val appId = json.optString("appId", "")
        if (appId != APP_ID) {
            throw IllegalArgumentException("This backup belongs to a different app ($appId).")
        }
        val schemaVersion = json.optInt("schemaVersion", -1)
        if (schemaVersion <= 0 || schemaVersion > AppDatabase.SCHEMA_VERSION) {
            throw IllegalArgumentException(
                "Incompatible backup database schema version ($schemaVersion)."
            )
        }
        val counts = json.optJSONObject("counts") ?: JSONObject()
        return BackupManifest(
            appId = appId,
            appVersion = json.optString("appVersion", "1.0"),
            schemaVersion = schemaVersion,
            createdAtIso = json.optString("createdAt", ""),
            productsCount = counts.optInt("products", 0),
            categoriesCount = counts.optInt("categories", 0),
            imagesCount = counts.optInt("images", 0),
            orderNotesCount = counts.optInt("orderNotes", 0),
            hasLogo = counts.optBoolean("hasLogo", false)
        )
    }

    private fun hasValidSqliteHeader(file: File): Boolean {
        if (!file.exists() || file.length() < 16) return false
        val header = ByteArray(16)
        FileInputStream(file).use { it.read(header) }
        return String(header, Charsets.US_ASCII) == "SQLite format 3\u0000"
    }

    private fun addFileToZip(zos: ZipOutputStream, file: File, entryName: String) {
        if (!file.exists() || !file.isFile) return
        zos.putNextEntry(ZipEntry(entryName))
        FileInputStream(file).use { fis ->
            fis.copyTo(zos)
        }
        zos.closeEntry()
    }

    fun shareBackupZip(context: Context, contentUri: Uri): Boolean {
        val shareIntent = Intent(Intent.ACTION_SEND).apply {
            type = "application/zip"
            putExtra(Intent.EXTRA_STREAM, contentUri)
            putExtra(Intent.EXTRA_SUBJECT, "Creative Layers Backup")
            clipData = ClipData.newRawUri("Backup ZIP", contentUri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        return try {
            context.startActivity(Intent.createChooser(shareIntent, "Share Backup ZIP"))
            true
        } catch (_: Exception) {
            false
        }
    }

    /**
     * Restarts the app process / backstack so Room, ViewModels, and Coil caches reload restored data cleanly.
     */
    fun restartAppState(context: Context) {
        val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
        }
        if (launchIntent != null) {
            context.startActivity(launchIntent)
        }
        Runtime.getRuntime().exit(0)
    }
}
