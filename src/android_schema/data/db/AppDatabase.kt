package com.creativelayers.catalogue.data.db

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase
import com.creativelayers.catalogue.data.db.dao.AppCounterDao
import com.creativelayers.catalogue.data.db.dao.BusinessProfileDao
import com.creativelayers.catalogue.data.db.dao.CategoryDao
import com.creativelayers.catalogue.data.db.dao.OrderNoteDao
import com.creativelayers.catalogue.data.db.dao.ProductDao
import com.creativelayers.catalogue.data.db.entity.AppCounter
import com.creativelayers.catalogue.data.db.entity.BusinessProfile
import com.creativelayers.catalogue.data.db.entity.Category
import com.creativelayers.catalogue.data.db.entity.OrderNote
import com.creativelayers.catalogue.data.db.entity.OrderNoteItem
import com.creativelayers.catalogue.data.db.entity.Product
import com.creativelayers.catalogue.data.db.entity.ProductImage
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

/**
 * Reusable v1 -> v2 migration helper:
 * - Adds permanent `productNumber` column to `products`
 * - Assigns sequential IDs in `createdAt ASC, id ASC` order (oldest = PD 001)
 * - Creates unique index on `productNumber`
 * - Creates `app_counters` table and initializes `product_number` counter without deleting any existing data
 */
object ProductMigrationHelper {
    fun migrateV1ToV2(db: SupportSQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS `app_counters` (
                `key` TEXT NOT NULL,
                `lastUsedNumber` INTEGER NOT NULL,
                PRIMARY KEY(`key`)
            )
            """.trimIndent()
        )

        db.execSQL(
            "ALTER TABLE `products` ADD COLUMN `productNumber` INTEGER NOT NULL DEFAULT 0"
        )

        var nextNumber = 0
        db.query("SELECT id FROM `products` ORDER BY `createdAt` ASC, `id` ASC").use { cursor ->
            while (cursor.moveToNext()) {
                val productId = cursor.getLong(0)
                nextNumber += 1
                db.execSQL(
                    "UPDATE `products` SET `productNumber` = ? WHERE `id` = ?",
                    arrayOf<Any>(nextNumber, productId)
                )
            }
        }

        db.execSQL(
            "CREATE UNIQUE INDEX IF NOT EXISTS `index_products_productNumber` ON `products` (`productNumber`)"
        )

        db.execSQL(
            "INSERT OR REPLACE INTO `app_counters` (`key`, `lastUsedNumber`) VALUES (?, ?)",
            arrayOf<Any>(AppCounter.PRODUCT_NUMBER_KEY, nextNumber)
        )
    }
}

@Database(
    entities = [
        Category::class,
        Product::class,
        ProductImage::class,
        OrderNote::class,
        OrderNoteItem::class,
        BusinessProfile::class,
        AppCounter::class
    ],
    version = 2,
    exportSchema = true
)
abstract class AppDatabase : RoomDatabase() {

    abstract fun categoryDao(): CategoryDao
    abstract fun productDao(): ProductDao
    abstract fun orderNoteDao(): OrderNoteDao
    abstract fun businessProfileDao(): BusinessProfileDao
    abstract fun appCounterDao(): AppCounterDao

    companion object {
        const val DB_NAME = "creative_layers_catalogue.db"
        const val SCHEMA_VERSION = 2

        val MIGRATION_1_2: Migration = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                ProductMigrationHelper.migrateV1ToV2(db)
            }
        }

        @Volatile
        private var INSTANCE: AppDatabase? = null

        fun getDatabase(context: Context, scope: CoroutineScope): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    DB_NAME
                )
                    .addMigrations(MIGRATION_1_2)
                    // No destructive fallback - safe migrations only
                    .addCallback(AppDatabaseCallback(scope))
                    .build()
                INSTANCE = instance
                instance
            }
        }

        /**
         * Flushes WAL journal into the main database file and closes the Room instance
         * so the SQLite database file can be cleanly archived or replaced.
         */
        fun checkpointAndClose() {
            synchronized(this) {
                val db = INSTANCE ?: return
                try {
                    db.openHelper.writableDatabase.query("PRAGMA wal_checkpoint(TRUNCATE)").use { cursor ->
                        cursor.moveToFirst()
                    }
                } catch (_: Exception) {
                    // Best-effort checkpoint if database was already closed
                }
                if (db.isOpen) {
                    db.close()
                }
                INSTANCE = null
            }
        }

        private class AppDatabaseCallback(
            private val scope: CoroutineScope
        ) : RoomDatabase.Callback() {
            override fun onCreate(db: SupportSQLiteDatabase) {
                super.onCreate(db)
                INSTANCE?.let { database ->
                    scope.launch(Dispatchers.IO) {
                        populateInitialData(database)
                    }
                }
            }
        }

        suspend fun populateInitialData(database: AppDatabase) {
            // Seed default categories requested: Keychains, Figurines, Utility, Custom
            val categoryDao = database.categoryDao()
            categoryDao.insertCategories(
                listOf(
                    Category(name = "Keychains", sortOrder = 1),
                    Category(name = "Figurines", sortOrder = 2),
                    Category(name = "Utility", sortOrder = 3),
                    Category(name = "Custom", sortOrder = 4)
                )
            )

            // Seed initial BusinessProfile
            val profileDao = database.businessProfileDao()
            profileDao.insertBusinessProfile(
                BusinessProfile(
                    id = 1L,
                    name = "Creative Layers",
                    phone = "+91 98765 43210",
                    address = "3D Printing Studio, Tech Hub, India"
                )
            )

            // Initialize permanent product ID counter
            database.appCounterDao().upsertCounter(
                AppCounter(
                    key = AppCounter.PRODUCT_NUMBER_KEY,
                    lastUsedNumber = 0
                )
            )
        }
    }
}
