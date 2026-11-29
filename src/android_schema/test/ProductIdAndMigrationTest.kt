package com.creativelayers.catalogue

import android.content.ContentValues
import android.database.sqlite.SQLiteDatabase
import androidx.sqlite.db.SupportSQLiteDatabase
import androidx.sqlite.db.SupportSQLiteOpenHelper
import androidx.sqlite.db.framework.FrameworkSQLiteOpenHelperFactory
import androidx.test.core.app.ApplicationProvider
import com.creativelayers.catalogue.data.db.ProductMigrationHelper
import com.creativelayers.catalogue.data.db.entity.AppCounter
import com.creativelayers.catalogue.util.formatProductId
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class ProductIdAndMigrationTest {

    @Test
    fun formatProductId_formatsThreeDigitZeroPaddingAndExpandsAbove999() {
        assertEquals("PD 001", formatProductId(1))
        assertEquals("PD 012", formatProductId(12))
        assertEquals("PD 105", formatProductId(105))
        assertEquals("PD 999", formatProductId(999))
        assertEquals("PD 1000", formatProductId(1000))
    }

    @Test
    fun migration1To2_assignsIdsByCreatedAtOrderAndPreservesCounterAfterDelete() {
        val context = ApplicationProvider.getApplicationContext<android.content.Context>()
        val callback = object : SupportSQLiteOpenHelper.Callback(1) {
            override fun onCreate(db: SupportSQLiteDatabase) {
                db.execSQL(
                    """
                    CREATE TABLE `products` (
                        `id` INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                        `name` TEXT NOT NULL,
                        `caption` TEXT NOT NULL,
                        `price` REAL NOT NULL,
                        `categoryId` INTEGER,
                        `createdAt` INTEGER NOT NULL,
                        `updatedAt` INTEGER NOT NULL
                    )
                    """.trimIndent()
                )
            }

            override fun onUpgrade(db: SupportSQLiteDatabase, oldVersion: Int, newVersion: Int) {}
        }

        val helper = FrameworkSQLiteOpenHelperFactory().create(
            SupportSQLiteOpenHelper.Configuration.builder(context)
                .name(null) // in-memory SQLite database
                .callback(callback)
                .build()
        )

        val db = helper.writableDatabase
        try {
            // Insert 3 existing v1 products out of chronological order
            db.insert("products", SQLiteDatabase.CONFLICT_ABORT, ContentValues().apply {
                put("id", 10L)
                put("name", "Dragon")
                put("caption", "Articulated")
                put("price", 3800.0)
                put("createdAt", 3000L) // newest
                put("updatedAt", 3000L)
            })
            db.insert("products", SQLiteDatabase.CONFLICT_ABORT, ContentValues().apply {
                put("id", 11L)
                put("name", "Keychain")
                put("caption", "Custom tag")
                put("price", 250.0)
                put("createdAt", 1000L) // oldest -> must get PD 001
                put("updatedAt", 1000L)
            })
            db.insert("products", SQLiteDatabase.CONFLICT_ABORT, ContentValues().apply {
                put("id", 12L)
                put("name", "Planter")
                put("caption", "Voronoi")
                put("price", 1950.0)
                put("createdAt", 2000L) // middle -> must get PD 002
                put("updatedAt", 2000L)
            })

            // Run v1 -> v2 migration
            ProductMigrationHelper.migrateV1ToV2(db)

            val assigned = mutableMapOf<Long, Pair<String, Int>>()
            db.query("SELECT id, name, productNumber FROM products").use { c ->
                while (c.moveToNext()) {
                    assigned[c.getLong(0)] = c.getString(1) to c.getInt(2)
                }
            }

            // Verify existing rows retained and numbered oldest-first
            assertEquals(3, assigned.size)
            assertEquals("Keychain" to 1, assigned[11L])
            assertEquals("PD 001", formatProductId(assigned[11L]!!.second))
            assertEquals("Planter" to 2, assigned[12L])
            assertEquals("PD 002", formatProductId(assigned[12L]!!.second))
            assertEquals("Dragon" to 3, assigned[10L])
            assertEquals("PD 003", formatProductId(assigned[10L]!!.second))

            // Verify counter initialized to 3
            var counterVal = -1
            db.query(
                "SELECT lastUsedNumber FROM app_counters WHERE `key` = ?",
                arrayOf(AppCounter.PRODUCT_NUMBER_KEY)
            ).use { c ->
                assertTrue(c.moveToFirst())
                counterVal = c.getInt(0)
            }
            assertEquals(3, counterVal)

            // Simulate deleting newest product (PD 003); counter must stay 3 so next insert gets PD 004
            db.execSQL("DELETE FROM products WHERE id = 10")
            db.query(
                "SELECT lastUsedNumber FROM app_counters WHERE `key` = ?",
                arrayOf(AppCounter.PRODUCT_NUMBER_KEY)
            ).use { c ->
                assertTrue(c.moveToFirst())
                assertEquals(3, c.getInt(0))
            }
        } finally {
            helper.close()
        }
    }
}
