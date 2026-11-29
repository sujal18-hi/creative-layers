package com.creativelayers.catalogue.data.db.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "app_counters")
data class AppCounter(
    @PrimaryKey
    val key: String = PRODUCT_NUMBER_KEY,
    val lastUsedNumber: Int = 0
) {
    companion object {
        const val PRODUCT_NUMBER_KEY = "product_number"
    }
}
