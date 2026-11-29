package com.creativelayers.catalogue.data.db.entity

import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "order_note_items",
    foreignKeys = [
        ForeignKey(
            entity = OrderNote::class,
            parentColumns = ["id"],
            childColumns = ["orderNoteId"],
            onDelete = ForeignKey.CASCADE
        ),
        ForeignKey(
            entity = Product::class,
            parentColumns = ["id"],
            childColumns = ["productId"],
            onDelete = ForeignKey.SET_NULL
        )
    ],
    indices = [Index("orderNoteId"), Index("productId")]
)
data class OrderNoteItem(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,
    val orderNoteId: Long,
    val productId: Long? = null,
    val productNameSnapshot: String,
    val priceSnapshot: Double,
    val quantity: Int = 1
)
