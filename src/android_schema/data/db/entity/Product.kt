package com.creativelayers.catalogue.data.db.entity

import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "products",
    foreignKeys = [
        ForeignKey(
            entity = Category::class,
            parentColumns = ["id"],
            childColumns = ["categoryId"],
            onDelete = ForeignKey.SET_NULL
        )
    ],
    indices = [
        Index("categoryId"),
        Index("name"),
        Index(value = ["productNumber"], unique = true)
    ]
)
data class Product(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,
    val productNumber: Int = 0,
    val name: String,
    val caption: String,
    val price: Double,
    val categoryId: Long? = null,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis()
)
