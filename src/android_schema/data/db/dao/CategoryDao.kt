package com.creativelayers.catalogue.data.db.dao

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import com.creativelayers.catalogue.data.db.entity.Category
import kotlinx.coroutines.flow.Flow

data class CategoryWithCount(
    val id: Long,
    val name: String,
    val sortOrder: Int,
    val productCount: Int
)

@Dao
interface CategoryDao {
    @Query("SELECT * FROM categories ORDER BY sortOrder ASC, name ASC")
    fun getAllCategories(): Flow<List<Category>>

    @Query("""
        SELECT c.id, c.name, c.sortOrder, COUNT(p.id) AS productCount
        FROM categories c
        LEFT JOIN products p ON p.categoryId = c.id
        GROUP BY c.id
        ORDER BY c.sortOrder ASC, c.name ASC
    """)
    fun getCategoriesWithProductCount(): Flow<List<CategoryWithCount>>

    @Query("SELECT COUNT(*) FROM products WHERE categoryId IS NULL")
    fun getUncategorizedProductCount(): Flow<Int>

    @Query("SELECT EXISTS(SELECT 1 FROM categories WHERE LOWER(TRIM(name)) = LOWER(TRIM(:name)) AND id != :excludeId)")
    suspend fun existsByName(name: String, excludeId: Long = 0L): Boolean

    @Query("SELECT COALESCE(MAX(sortOrder), 0) + 1 FROM categories")
    suspend fun getNextSortOrder(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertCategory(category: Category): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertCategories(categories: List<Category>)

    @Update
    suspend fun updateCategory(category: Category)

    @Update
    suspend fun updateCategories(categories: List<Category>)

    @Delete
    suspend fun deleteCategory(category: Category)
}
