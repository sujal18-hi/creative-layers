package com.creativelayers.catalogue.data.db.relation

import androidx.room.Embedded
import androidx.room.Relation
import com.creativelayers.catalogue.data.db.entity.Category
import com.creativelayers.catalogue.data.db.entity.Product
import com.creativelayers.catalogue.data.db.entity.ProductImage

data class ProductWithImages(
    @Embedded
    val product: Product,
    
    @Relation(
        parentColumn = "categoryId",
        entityColumn = "id"
    )
    val category: Category? = null,

    @Relation(
        parentColumn = "id",
        entityColumn = "productId"
    )
    val images: List<ProductImage> = emptyList()
)
