package com.creativelayers.catalogue.data.repository

import com.creativelayers.catalogue.data.db.dao.BusinessProfileDao
import com.creativelayers.catalogue.data.db.entity.BusinessProfile
import com.creativelayers.catalogue.data.storage.ImageStorage
import kotlinx.coroutines.flow.Flow
import java.io.InputStream

class ProfileRepository(
    private val businessProfileDao: BusinessProfileDao,
    private val imageStorage: ImageStorage
) {
    fun getBusinessProfile(): Flow<BusinessProfile?> = businessProfileDao.getBusinessProfile()

    suspend fun saveProfile(
        name: String,
        phone: String?,
        address: String?,
        logoPath: String?
    ) {
        val normalized = BusinessProfile(
            id = 1L,
            name = name.trim().ifEmpty { "Creative Layers" },
            logoPath = logoPath?.takeIf { it.isNotBlank() },
            phone = phone?.trim()?.takeIf { it.isNotEmpty() },
            address = address?.trim()?.takeIf { it.isNotEmpty() }
        )
        businessProfileDao.upsertBusinessProfile(normalized)
    }

    suspend fun updateProfile(profile: BusinessProfile) =
        businessProfileDao.upsertBusinessProfile(profile.copy(id = 1L))

    suspend fun updateLogo(inputStream: InputStream): Result<String> {
        val result = imageStorage.saveBusinessLogo(inputStream)
        if (result.isSuccess) {
            val path = result.getOrNull()
            val existing = businessProfileDao.getBusinessProfileOnce() ?: BusinessProfile(id = 1L)
            businessProfileDao.upsertBusinessProfile(existing.copy(logoPath = path))
        }
        return result
    }

    companion object {
        fun buildWhatsAppShareFooter(profile: BusinessProfile?): String {
            val bizName = profile?.name?.takeIf { it.isNotBlank() } ?: "Creative Layers"
            val parts = mutableListOf<String>()
            parts += "— $bizName"
            profile?.phone?.takeIf { it.isNotBlank() }?.let { parts += "Phone: $it" }
            profile?.address?.takeIf { it.isNotBlank() }?.let { parts += "Address: $it" }
            return parts.joinToString("\n")
        }
    }
}

