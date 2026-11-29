package com.creativelayers.catalogue.data.repository

import com.creativelayers.catalogue.data.db.dao.CategoryDao
import com.creativelayers.catalogue.data.db.dao.CategoryWithCount
import com.creativelayers.catalogue.data.db.entity.Category
import kotlinx.coroutines.flow.Flow

class CategoryRepository(private val categoryDao: CategoryDao) {
    fun getAllCategories(): Flow<List<Category>> = categoryDao.getAllCategories()

    fun getCategoriesWithProductCount(): Flow<List<CategoryWithCount>> =
        categoryDao.getCategoriesWithProductCount()

    fun getUncategorizedProductCount(): Flow<Int> =
        categoryDao.getUncategorizedProductCount()

    suspend fun addCategory(rawName: String): Result<Long> {
        val trimmed = rawName.trim()
        if (trimmed.isEmpty()) {
            return Result.failure(IllegalArgumentException("Section name cannot be empty"))
        }
        if (categoryDao.existsByName(trimmed)) {
            return Result.failure(IllegalArgumentException("A section named \"$trimmed\" already exists"))
        }
        val nextOrder = categoryDao.getNextSortOrder()
        val id = categoryDao.insertCategory(Category(name = trimmed, sortOrder = nextOrder))
        return Result.success(id)
    }

    suspend fun renameCategory(category: Category, rawNewName: String): Result<Unit> {
        val trimmed = rawNewName.trim()
        if (trimmed.isEmpty()) {
            return Result.failure(IllegalArgumentException("Section name cannot be empty"))
        }
        if (categoryDao.existsByName(trimmed, excludeId = category.id)) {
            return Result.failure(IllegalArgumentException("A section named \"$trimmed\" already exists"))
        }
        categoryDao.updateCategory(category.copy(name = trimmed))
        return Result.success(Unit)
    }

    /**
     * Deletes the section only. Because Product.categoryId has ForeignKey.SET_NULL,
     * products in this section automatically become Uncategorized (categoryId = null).
     */
    suspend fun deleteCategory(category: Category) {
        categoryDao.deleteCategory(category)
    }

    suspend fun reorderCategories(orderedCategories: List<Category>) {
        val updated = orderedCategories.mapIndexed { index, category ->
            category.copy(sortOrder = index + 1)
        }
        categoryDao.updateCategories(updated)
    }
}
