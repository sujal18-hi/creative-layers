package com.creativelayers.catalogue.data.repository

import com.creativelayers.catalogue.data.db.dao.AppCounterDao
import com.creativelayers.catalogue.data.db.dao.ProductDao
import com.creativelayers.catalogue.data.db.entity.Product
import com.creativelayers.catalogue.data.db.entity.ProductImage
import com.creativelayers.catalogue.data.db.relation.ProductWithImages
import com.creativelayers.catalogue.data.storage.ImageStorage
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import java.io.InputStream

class ProductRepository(
    private val productDao: ProductDao,
    private val appCounterDao: AppCounterDao,
    private val imageStorage: ImageStorage
) {
    fun getFilteredProducts(
        categoryId: Long? = null,
        query: String = "",
        orderBy: String = "newest"
    ): Flow<List<ProductWithImages>> {
        return productDao.getFilteredProducts(categoryId, query, orderBy)
    }

    fun getProductWithImagesFlow(id: Long): Flow<ProductWithImages?> {
        return productDao.getProductWithImagesFlow(id)
    }

    fun observeNextProductNumber(): Flow<Int> {
        return appCounterDao.observeLastUsedNumber().map { lastUsed ->
            (lastUsed ?: 0) + 1
        }
    }

    suspend fun getProductById(id: Long): ProductWithImages? {
        return productDao.getProductWithImagesById(id)
    }

    suspend fun insertProduct(product: Product, imageStreams: List<InputStream>): Long {
        val assignedNumber = if (product.productNumber > 0) {
            product.productNumber
        } else {
            appCounterDao.allocateNextProductNumber()
        }
        val productId = productDao.insertProduct(product.copy(productNumber = assignedNumber))
        val savedImages = mutableListOf<ProductImage>()
        imageStreams.take(10).forEachIndexed { index, stream ->
            val result = imageStorage.saveProductImage(stream)
            result.getOrNull()?.let { path ->
                savedImages += ProductImage(
                    productId = productId,
                    filePath = path,
                    position = index
                )
            }
        }
        if (savedImages.isNotEmpty()) {
            productDao.insertProductImages(savedImages)
        }
        return productId
    }

    /**
     * Updates a product and its ordered list of images.
     * New products automatically receive a monotonic permanent productNumber (never reused after deletion).
     * Existing products always preserve their original read-only productNumber.
     * Removed image files are deleted ONLY after the Room update succeeds.
     */
    suspend fun saveEditedProduct(
        product: Product,
        orderedExistingPaths: List<String>,
        newImageStreams: List<InputStream>,
        removedPathsToDeleteAfterSave: List<String>
    ): Long {
        val isNew = product.id == 0L
        val now = System.currentTimeMillis()
        val preservedNumber = if (isNew) {
            appCounterDao.allocateNextProductNumber()
        } else {
            val existing = productDao.getProductWithImagesById(product.id)?.product
            existing?.productNumber?.takeIf { it > 0 } ?: product.productNumber
        }

        val productToSave = product.copy(
            productNumber = preservedNumber,
            createdAt = if (isNew) now else product.createdAt,
            updatedAt = now
        )

        val productId = if (isNew) {
            productDao.insertProduct(productToSave)
        } else {
            productDao.updateProduct(productToSave)
            product.id
        }

        val combinedPaths = orderedExistingPaths.toMutableList()
        for (stream in newImageStreams) {
            if (combinedPaths.size >= 10) break
            imageStorage.saveProductImage(stream).getOrNull()?.let { savedPath ->
                combinedPaths.add(savedPath)
            }
        }

        productDao.deleteImagesForProduct(productId)
        val imageEntities = combinedPaths.take(10).mapIndexed { index, path ->
            ProductImage(
                productId = productId,
                filePath = path,
                position = index
            )
        }
        if (imageEntities.isNotEmpty()) {
            productDao.insertProductImages(imageEntities)
        }

        // Delete removed files only AFTER Room commit succeeds (no orphan files)
        if (removedPathsToDeleteAfterSave.isNotEmpty()) {
            imageStorage.deleteImageFiles(removedPathsToDeleteAfterSave)
        }

        return productId
    }

    suspend fun updateProduct(product: Product) {
        productDao.updateProduct(product.copy(updatedAt = System.currentTimeMillis()))
    }

    suspend fun deleteProduct(productWithImages: ProductWithImages) {
        val pathsToDelete = productWithImages.images.map { it.filePath }
        productDao.deleteProduct(productWithImages.product)
        // Cascade removes product_images rows; app_counters is intentionally untouched so IDs are never reused
        imageStorage.deleteImageFiles(pathsToDelete)
    }

    suspend fun cleanupOrphans(): Int {
        val referenced = productDao.getAllReferencedImagePaths().toSet()
        return imageStorage.cleanupOrphanImages(referenced).getOrDefault(0)
    }
}
