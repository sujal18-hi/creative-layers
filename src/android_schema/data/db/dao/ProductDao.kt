package com.creativelayers.catalogue.data.db.dao

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Update
import com.creativelayers.catalogue.data.db.entity.Product
import com.creativelayers.catalogue.data.db.entity.ProductImage
import com.creativelayers.catalogue.data.db.relation.ProductWithImages
import kotlinx.coroutines.flow.Flow

@Dao
interface ProductDao {
    @Transaction
    @Query("""
        SELECT * FROM products
        WHERE (:categoryId IS NULL
               OR (:categoryId = -1 AND categoryId IS NULL)
               OR categoryId = :categoryId)
          AND (
              trim(:query) = ''
              OR name LIKE '%' || trim(:query) || '%'
              OR caption LIKE '%' || trim(:query) || '%'
              OR ('PD ' || printf('%03d', productNumber)) LIKE '%' || trim(:query) || '%'
              OR ('PD' || printf('%03d', productNumber)) LIKE '%' || replace(trim(:query), ' ', '') || '%'
              OR ('PD ' || CAST(productNumber AS TEXT)) LIKE '%' || trim(:query) || '%'
              OR CAST(productNumber AS TEXT) LIKE '%' || trim(:query) || '%'
          )
        ORDER BY
            CASE WHEN :orderBy = 'name' THEN name END ASC,
            CASE WHEN :orderBy = 'price_asc' THEN price END ASC,
            CASE WHEN :orderBy = 'price_desc' THEN price END DESC,
            CASE WHEN :orderBy = 'newest' THEN createdAt END DESC
    """)
    fun getFilteredProducts(
        categoryId: Long? = null,
        query: String = "",
        orderBy: String = "newest"
    ): Flow<List<ProductWithImages>>

    @Transaction
    @Query("SELECT * FROM products WHERE id = :productId")
    suspend fun getProductWithImagesById(productId: Long): ProductWithImages?

    @Transaction
    @Query("SELECT * FROM products WHERE id = :productId")
    fun getProductWithImagesFlow(productId: Long): Flow<ProductWithImages?>

    @Query("SELECT filePath FROM product_images")
    suspend fun getAllReferencedImagePaths(): List<String>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertProduct(product: Product): Long

    @Update
    suspend fun updateProduct(product: Product)

    @Delete
    suspend fun deleteProduct(product: Product)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertProductImages(images: List<ProductImage>)

    @Query("DELETE FROM product_images WHERE productId = :productId")
    suspend fun deleteImagesForProduct(productId: Long)
}
