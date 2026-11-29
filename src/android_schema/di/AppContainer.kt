package com.creativelayers.catalogue.di

import android.content.Context
import com.creativelayers.catalogue.data.db.AppDatabase
import com.creativelayers.catalogue.data.repository.CategoryRepository
import com.creativelayers.catalogue.data.repository.OrderNoteRepository
import com.creativelayers.catalogue.data.repository.ProductRepository
import com.creativelayers.catalogue.data.repository.ProfileRepository
import com.creativelayers.catalogue.data.storage.ImageStorage
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers

class AppContainer(context: Context) {
    private val applicationScope = CoroutineScope(Dispatchers.Default)

    private val database: AppDatabase by lazy {
        AppDatabase.getDatabase(context, applicationScope)
    }

    val imageStorage: ImageStorage by lazy {
        ImageStorage(context)
    }

    val productRepository: ProductRepository by lazy {
        ProductRepository(database.productDao(), database.appCounterDao(), imageStorage)
    }

    val categoryRepository: CategoryRepository by lazy {
        CategoryRepository(database.categoryDao())
    }

    val orderNoteRepository: OrderNoteRepository by lazy {
        OrderNoteRepository(database.orderNoteDao())
    }

    val profileRepository: ProfileRepository by lazy {
        ProfileRepository(database.businessProfileDao(), imageStorage)
    }
}
