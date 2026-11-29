package com.creativelayers.catalogue.util

import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import androidx.core.content.FileProvider
import com.creativelayers.catalogue.data.db.entity.BusinessProfile
import com.creativelayers.catalogue.data.db.relation.ProductWithImages
import java.io.File
import java.text.NumberFormat
import java.util.Locale

enum class WhatsAppTarget(val packageName: String?, val label: String) {
    WHATSAPP("com.whatsapp", "WhatsApp"),
    WHATSAPP_BUSINESS("com.whatsapp.w4b", "WhatsApp Business"),
    SYSTEM_CHOOSER(null, "Other Apps (Share Sheet)")
}

data class ShareDispatchResult(
    val launched: Boolean,
    val usedFallbackChooser: Boolean,
    val message: String
)

object WhatsAppShareHelper {

    const val PACKAGE_WHATSAPP = "com.whatsapp"
    const val PACKAGE_WHATSAPP_BUSINESS = "com.whatsapp.w4b"

    fun formatIndianRupees(price: Double): String {
        val formatter = NumberFormat.getCurrencyInstance(Locale("en", "IN"))
        formatter.maximumFractionDigits = 0
        return formatter.format(price)
    }

    /**
     * Formats product name, price in ₹, caption, and business name with phone.
     */
    fun buildShareMessage(
        productWithImages: ProductWithImages,
        businessProfile: BusinessProfile?
    ): String {
        val product = productWithImages.product
        val bizName = businessProfile?.name?.takeIf { it.isNotBlank() } ?: "Creative Layers"
        val bizPhone = businessProfile?.phone?.takeIf { it.isNotBlank() }

        val lines = mutableListOf<String>()
        lines += "*${product.name}*"
        if (product.productNumber > 0) {
            lines += "ID: ${formatProductId(product.productNumber)}"
        }
        lines += "Price: ${formatIndianRupees(product.price)}"

        val caption = product.caption.trim()
        if (caption.isNotEmpty()) {
            lines += ""
            lines += caption
        }

        lines += ""
        lines += if (bizPhone != null) {
            "— *$bizName* ($bizPhone)"
        } else {
            "— *$bizName*"
        }

        return lines.joinToString("\n")
    }

    fun isPackageInstalled(context: Context, packageName: String): Boolean {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                context.packageManager.getPackageInfo(
                    packageName,
                    PackageManager.PackageInfoFlags.of(0)
                )
            } else {
                @Suppress("DEPRECATION")
                context.packageManager.getPackageInfo(packageName, 0)
            }
            true
        } catch (_: PackageManager.NameNotFoundException) {
            false
        }
    }

    fun getAvailableWhatsAppTargets(context: Context): List<WhatsAppTarget> {
        val targets = mutableListOf<WhatsAppTarget>()
        if (isPackageInstalled(context, PACKAGE_WHATSAPP)) {
            targets += WhatsAppTarget.WHATSAPP
        }
        if (isPackageInstalled(context, PACKAGE_WHATSAPP_BUSINESS)) {
            targets += WhatsAppTarget.WHATSAPP_BUSINESS
        }
        targets += WhatsAppTarget.SYSTEM_CHOOSER
        return targets
    }

    /**
     * Resolves valid local files to content:// URIs using FileProvider.
     */
    fun buildImageContentUris(
        context: Context,
        productWithImages: ProductWithImages
    ): ArrayList<Uri> {
        val authority = "${context.packageName}.fileprovider"
        val uris = ArrayList<Uri>()
        val sortedImages = productWithImages.images.sortedBy { it.position }

        for (image in sortedImages) {
            val file = File(image.filePath)
            if (file.exists() && file.isFile) {
                val uri = FileProvider.getUriForFile(context, authority, file)
                uris.add(uri)
            }
        }
        return uris
    }

    /**
     * Shares product images + formatted text.
     * Targets WhatsApp (`com.whatsapp` or `com.whatsapp.w4b`) first when installed,
     * grants URI read permissions properly (including ClipData for ACTION_SEND_MULTIPLE),
     * and gracefully falls back to the system share sheet if WhatsApp is not installed.
     */
    fun shareProduct(
        context: Context,
        productWithImages: ProductWithImages,
        businessProfile: BusinessProfile?,
        preferredTarget: WhatsAppTarget = WhatsAppTarget.WHATSAPP
    ): ShareDispatchResult {
        val shareText = buildShareMessage(productWithImages, businessProfile)
        val imageUris = buildImageContentUris(context, productWithImages)

        val baseIntent = createShareIntent(shareText, imageUris)

        // Resolve target WhatsApp package if requested
        val targetPackage = when (preferredTarget) {
            WhatsAppTarget.WHATSAPP -> when {
                isPackageInstalled(context, PACKAGE_WHATSAPP) -> PACKAGE_WHATSAPP
                isPackageInstalled(context, PACKAGE_WHATSAPP_BUSINESS) -> PACKAGE_WHATSAPP_BUSINESS
                else -> null
            }
            WhatsAppTarget.WHATSAPP_BUSINESS -> when {
                isPackageInstalled(context, PACKAGE_WHATSAPP_BUSINESS) -> PACKAGE_WHATSAPP_BUSINESS
                isPackageInstalled(context, PACKAGE_WHATSAPP) -> PACKAGE_WHATSAPP
                else -> null
            }
            WhatsAppTarget.SYSTEM_CHOOSER -> null
        }

        if (targetPackage != null) {
            val targetedIntent = Intent(baseIntent).apply {
                setPackage(targetPackage)
            }
            // Explicitly grant URI read permissions to the target WhatsApp package
            for (uri in imageUris) {
                context.grantUriPermission(
                    targetPackage,
                    uri,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                )
            }

            return try {
                context.startActivity(targetedIntent)
                ShareDispatchResult(
                    launched = true,
                    usedFallbackChooser = false,
                    message = "Opening ${if (targetPackage == PACKAGE_WHATSAPP_BUSINESS) "WhatsApp Business" else "WhatsApp"}..."
                )
            } catch (_: ActivityNotFoundException) {
                launchSystemShareSheet(
                    context = context,
                    baseIntent = baseIntent,
                    imageUris = imageUris,
                    whatsAppMissing = true
                )
            }
        }

        val whatsAppMissing = preferredTarget != WhatsAppTarget.SYSTEM_CHOOSER
        return launchSystemShareSheet(
            context = context,
            baseIntent = baseIntent,
            imageUris = imageUris,
            whatsAppMissing = whatsAppMissing
        )
    }

    private fun createShareIntent(shareText: String, imageUris: ArrayList<Uri>): Intent {
        return when {
            imageUris.isEmpty() -> {
                Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_TEXT, shareText)
                }
            }
            imageUris.size == 1 -> {
                val singleUri = imageUris.first()
                Intent(Intent.ACTION_SEND).apply {
                    type = "image/*"
                    putExtra(Intent.EXTRA_STREAM, singleUri)
                    putExtra(Intent.EXTRA_TEXT, shareText)
                    clipData = ClipData.newRawUri("Product image", singleUri)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
            }
            else -> {
                Intent(Intent.ACTION_SEND_MULTIPLE).apply {
                    type = "image/*"
                    putParcelableArrayListExtra(Intent.EXTRA_STREAM, imageUris)
                    putExtra(Intent.EXTRA_TEXT, shareText)
                    // Attach all URIs to ClipData so FLAG_GRANT_READ_URI_PERMISSION covers every image
                    val clip = ClipData.newRawUri("Product images", imageUris.first())
                    for (i in 1 until imageUris.size) {
                        clip.addItem(ClipData.Item(imageUris[i]))
                    }
                    clipData = clip
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
            }
        }
    }

    private fun launchSystemShareSheet(
        context: Context,
        baseIntent: Intent,
        imageUris: ArrayList<Uri>,
        whatsAppMissing: Boolean
    ): ShareDispatchResult {
        // Grant URI read permissions for all candidate chooser handlers on older API levels
        val resInfos = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            context.packageManager.queryIntentActivities(
                baseIntent,
                PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_DEFAULT_ONLY.toLong())
            )
        } else {
            @Suppress("DEPRECATION")
            context.packageManager.queryIntentActivities(baseIntent, PackageManager.MATCH_DEFAULT_ONLY)
        }

        for (resolveInfo in resInfos) {
            val pkg = resolveInfo.activityInfo.packageName
            for (uri in imageUris) {
                context.grantUriPermission(pkg, uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
        }

        val chooser = Intent.createChooser(baseIntent, "Share product").apply {
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }

        return try {
            context.startActivity(chooser)
            ShareDispatchResult(
                launched = true,
                usedFallbackChooser = true,
                message = if (whatsAppMissing) {
                    "WhatsApp is not installed. Opened system share sheet instead."
                } else {
                    "Opened system share sheet."
                }
            )
        } catch (_: ActivityNotFoundException) {
            ShareDispatchResult(
                launched = false,
                usedFallbackChooser = true,
                message = "No compatible sharing app found on this device."
            )
        }
    }
}
