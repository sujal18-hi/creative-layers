package com.creativelayers.catalogue.ui.components

import android.content.Context
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.creativelayers.catalogue.data.db.entity.BusinessProfile
import com.creativelayers.catalogue.data.db.relation.ProductWithImages
import com.creativelayers.catalogue.util.WhatsAppShareHelper
import com.creativelayers.catalogue.util.WhatsAppTarget

/**
 * Triggers sharing for a product.
 * - If both WhatsApp and WhatsApp Business are installed, shows a lightweight choice dialog.
 * - If only one is installed, opens it immediately.
 * - If neither is installed, falls back directly to the Android system share sheet and reports status.
 */
@Composable
fun ProductShareCoordinator(
    context: Context,
    productToShare: ProductWithImages?,
    businessProfile: BusinessProfile?,
    onDismiss: () -> Unit,
    onResultMessage: (String) -> Unit
) {
    if (productToShare == null) return

    val hasWhatsApp = remember(productToShare) {
        WhatsAppShareHelper.isPackageInstalled(context, WhatsAppShareHelper.PACKAGE_WHATSAPP)
    }
    val hasWhatsAppBiz = remember(productToShare) {
        WhatsAppShareHelper.isPackageInstalled(context, WhatsAppShareHelper.PACKAGE_WHATSAPP_BUSINESS)
    }

    LaunchedEffect(productToShare) {
        if (!hasWhatsApp && !hasWhatsAppBiz) {
            val result = WhatsAppShareHelper.shareProduct(
                context = context,
                productWithImages = productToShare,
                businessProfile = businessProfile,
                preferredTarget = WhatsAppTarget.WHATSAPP
            )
            onResultMessage(result.message)
            onDismiss()
        } else if (hasWhatsApp && !hasWhatsAppBiz) {
            val result = WhatsAppShareHelper.shareProduct(
                context = context,
                productWithImages = productToShare,
                businessProfile = businessProfile,
                preferredTarget = WhatsAppTarget.WHATSAPP
            )
            onResultMessage(result.message)
            onDismiss()
        } else if (!hasWhatsApp && hasWhatsAppBiz) {
            val result = WhatsAppShareHelper.shareProduct(
                context = context,
                productWithImages = productToShare,
                businessProfile = businessProfile,
                preferredTarget = WhatsAppTarget.WHATSAPP_BUSINESS
            )
            onResultMessage(result.message)
            onDismiss()
        }
    }

    if (hasWhatsApp && hasWhatsAppBiz) {
        AlertDialog(
            onDismissRequest = onDismiss,
            icon = { Icon(Icons.Default.Share, contentDescription = null) },
            title = { Text("Share ${productToShare.product.name}") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = "Choose how to share ${productToShare.images.size.coerceAtLeast(1)} attachment(s) and details:",
                        style = MaterialTheme.typography.bodyMedium
                    )
                    Button(
                        onClick = {
                            val result = WhatsAppShareHelper.shareProduct(
                                context = context,
                                productWithImages = productToShare,
                                businessProfile = businessProfile,
                                preferredTarget = WhatsAppTarget.WHATSAPP
                            )
                            onResultMessage(result.message)
                            onDismiss()
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("Share to WhatsApp")
                    }
                    OutlinedButton(
                        onClick = {
                            val result = WhatsAppShareHelper.shareProduct(
                                context = context,
                                productWithImages = productToShare,
                                businessProfile = businessProfile,
                                preferredTarget = WhatsAppTarget.WHATSAPP_BUSINESS
                            )
                            onResultMessage(result.message)
                            onDismiss()
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("Share to WhatsApp Business")
                    }
                    TextButton(
                        onClick = {
                            val result = WhatsAppShareHelper.shareProduct(
                                context = context,
                                productWithImages = productToShare,
                                businessProfile = businessProfile,
                                preferredTarget = WhatsAppTarget.SYSTEM_CHOOSER
                            )
                            onResultMessage(result.message)
                            onDismiss()
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("Other Apps (System Share Sheet)")
                    }
                }
            },
            confirmButton = {},
            dismissButton = {
                TextButton(onClick = onDismiss) {
                    Text("Cancel")
                }
            }
        )
    }
}
