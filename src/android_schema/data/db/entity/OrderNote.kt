package com.creativelayers.catalogue.data.db.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

enum class OrderStatus {
    PENDING, DONE
}

@Entity(tableName = "order_notes")
data class OrderNote(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,
    val customerName: String,
    val phone: String? = null,
    val note: String,
    val status: OrderStatus = OrderStatus.PENDING,
    val createdAt: Long = System.currentTimeMillis()
)
