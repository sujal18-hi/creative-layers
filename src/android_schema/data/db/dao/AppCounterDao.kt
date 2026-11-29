package com.creativelayers.catalogue.data.db.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import com.creativelayers.catalogue.data.db.entity.AppCounter
import kotlinx.coroutines.flow.Flow

@Dao
interface AppCounterDao {
    @Query("SELECT lastUsedNumber FROM app_counters WHERE `key` = :key LIMIT 1")
    suspend fun getLastUsedNumber(key: String = AppCounter.PRODUCT_NUMBER_KEY): Int?

    @Query("SELECT lastUsedNumber FROM app_counters WHERE `key` = :key LIMIT 1")
    fun observeLastUsedNumber(key: String = AppCounter.PRODUCT_NUMBER_KEY): Flow<Int?>

    @Query("SELECT COALESCE(MAX(productNumber), 0) FROM products")
    suspend fun getMaxAssignedProductNumber(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertCounter(counter: AppCounter)

    /**
     * Atomically allocates the next permanent productNumber (highest ever used + 1)
     * and persists it so deleted product IDs are never reused.
     */
    @Transaction
    suspend fun allocateNextProductNumber(): Int {
        val currentCounter = getLastUsedNumber() ?: 0
        val maxExisting = getMaxAssignedProductNumber()
        val next = maxOf(currentCounter, maxExisting) + 1
        upsertCounter(AppCounter(key = AppCounter.PRODUCT_NUMBER_KEY, lastUsedNumber = next))
        return next
    }
}
