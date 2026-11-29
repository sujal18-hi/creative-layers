package com.creativelayers.catalogue.data.db.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "business_profile")
data class BusinessProfile(
    @PrimaryKey
    val id: Long = 1L,
    val name: String = "Creative Layers",
    val logoPath: String? = null,
    val phone: String? = null,
    val address: String? = null
)
