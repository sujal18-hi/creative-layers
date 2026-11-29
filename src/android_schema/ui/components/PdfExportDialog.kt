package com.creativelayers.catalogue.ui.components

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.PictureAsPdf
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.creativelayers.catalogue.data.db.entity.BusinessProfile
import com.creativelayers.catalogue.data.db.entity.Category
import com.creativelayers.catalogue.data.db.relation.ProductWithImages
import com.creativelayers.catalogue.pdf.CatalogueGenerator
import com.creativelayers.catalogue.pdf.GeneratedPdfResult
import com.creativelayers.catalogue.pdf.PdfGenerationProgress
import com.creativelayers.catalogue.pdf.PdfProductsPerPage
import kotlinx.coroutines.launch

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PdfExportDialog(
    visible: Boolean,
    products: List<ProductWithImages>,
    categories: List<Category>,
    businessProfile: BusinessProfile?,
    onDismiss: () -> Unit,
    onFeedbackMessage: (String) -> Unit
) {
    if (!visible) return

    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var includeAllProducts by remember(visible) { mutableStateOf(true) }
    var selectedCategoryIds by remember(visible) { mutableStateOf(categories.map { it.id }.toSet()) }
    var includeUncategorized by remember(visible) { mutableStateOf(true) }
    var layoutMode by remember(visible) { mutableStateOf(PdfProductsPerPage.FOUR) }

    var isGenerating by remember { mutableStateOf(false) }
    var progress by remember { mutableStateOf<PdfGenerationProgress?>(null) }
    var generatedResult by remember { mutableStateOf<GeneratedPdfResult?>(null) }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    val filteredProducts = remember(
        products,
        includeAllProducts,
        selectedCategoryIds,
        includeUncategorized
    ) {
        if (includeAllProducts) {
            products
        } else {
            products.filter { item ->
                val catId = item.product.categoryId
                if (catId == null) includeUncategorized else catId in selectedCategoryIds
            }
        }
    }

    val scopeSummary = remember(
        includeAllProducts,
        categories,
        selectedCategoryIds,
        includeUncategorized
    ) {
        if (includeAllProducts) {
            "All Products"
        } else {
            val names = categories.filter { it.id in selectedCategoryIds }.map { it.name }.toMutableList()
            if (includeUncategorized) names.add("Uncategorized")
            if (names.isEmpty()) "No sections selected" else names.joinToString(", ")
        }
    }

    AlertDialog(
        onDismissRequest = { if (!isGenerating) onDismiss() },
        icon = { Icon(Icons.Default.PictureAsPdf, contentDescription = null) },
        title = {
            Text(
                when {
                    isGenerating -> "Generating PDF Catalogue"
                    generatedResult != null -> "PDF Catalogue Ready"
                    else -> "Export PDF Catalogue"
                }
            )
        },
        text = {
            when {
                isGenerating -> {
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        val p = progress
                        val fraction = if (p != null && p.totalSteps > 0) {
                            p.currentStep.toFloat() / p.totalSteps.toFloat()
                        } else 0f
                        LinearProgressIndicator(
                            progress = { fraction },
                            modifier = Modifier.fillMaxWidth()
                        )
                        Text(
                            text = p?.statusText ?: "Preparing A4 pages...",
                            style = MaterialTheme.typography.bodyMedium
                        )
                    }
                }

                generatedResult != null -> {
                    val result = generatedResult!!
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Text(
                            text = "Created ${result.file.name} (${result.pageCount} A4 pages, ${result.productCount} products).",
                            style = MaterialTheme.typography.bodyMedium
                        )
                        Button(
                            onClick = {
                                val ok = CatalogueGenerator.sharePdf(context, result)
                                if (!ok) onFeedbackMessage("No PDF viewer or share app found.")
                            },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(Icons.Default.Share, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(8.dp))
                            Text("Share PDF (FileProvider)")
                        }
                        OutlinedButton(
                            onClick = {
                                scope.launch {
                                    val saveRes = CatalogueGenerator.saveToDownloads(context, result.file)
                                    saveRes.onSuccess { msg ->
                                        onFeedbackMessage(msg)
                                    }.onFailure { err ->
                                        onFeedbackMessage(err.localizedMessage ?: "Failed to save to Downloads")
                                    }
                                }
                            },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Icon(Icons.Default.Download, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(8.dp))
                            Text("Save to Downloads (MediaStore)")
                        }
                    }
                }

                else -> {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .verticalScroll(rememberScrollState()),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Text(
                            text = "Products to include",
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            FilterChip(
                                selected = includeAllProducts,
                                onClick = { includeAllProducts = true },
                                label = { Text("All (${products.size})") }
                            )
                            FilterChip(
                                selected = !includeAllProducts,
                                onClick = { includeAllProducts = false },
                                label = { Text("Selected Sections") }
                            )
                        }

                        if (!includeAllProducts) {
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                categories.forEach { cat ->
                                    val selected = cat.id in selectedCategoryIds
                                    FilterChip(
                                        selected = selected,
                                        onClick = {
                                            selectedCategoryIds = if (selected) {
                                                selectedCategoryIds - cat.id
                                            } else {
                                                selectedCategoryIds + cat.id
                                            }
                                        },
                                        label = { Text(cat.name) }
                                    )
                                }
                                FilterChip(
                                    selected = includeUncategorized,
                                    onClick = { includeUncategorized = !includeUncategorized },
                                    label = { Text("Uncategorized") }
                                )
                            }
                        }

                        Text(
                            text = "A4 Page Layout",
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            PdfProductsPerPage.entries.forEach { mode ->
                                FilterChip(
                                    selected = layoutMode == mode,
                                    onClick = { layoutMode = mode },
                                    label = { Text(mode.label) }
                                )
                            }
                        }

                        Text(
                            text = "Ready to generate ${filteredProducts.size} product(s) with cover page, page numbers & footer.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )

                        errorMessage?.let {
                            Text(
                                text = it,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.error
                            )
                        }
                    }
                }
            }
        },
        confirmButton = {
            if (!isGenerating && generatedResult == null) {
                Button(
                    enabled = filteredProducts.isNotEmpty(),
                    onClick = {
                        isGenerating = true
                        errorMessage = null
                        scope.launch {
                            val res = CatalogueGenerator.generate(
                                context = context,
                                businessProfile = businessProfile,
                                products = filteredProducts,
                                productsPerPage = layoutMode,
                                selectedSectionLabel = scopeSummary,
                                onProgress = { progress = it }
                            )
                            isGenerating = false
                            res.onSuccess { generatedResult = it }
                                .onFailure { errorMessage = it.localizedMessage ?: "PDF generation failed" }
                        }
                    }
                ) {
                    Text("Generate PDF")
                }
            } else if (generatedResult != null) {
                TextButton(onClick = {
                    generatedResult = null
                    onDismiss()
                }) {
                    Text("Done")
                }
            }
        },
        dismissButton = {
            if (!isGenerating && generatedResult == null) {
                TextButton(onClick = onDismiss) { Text("Cancel") }
            } else if (generatedResult != null) {
                TextButton(onClick = { generatedResult = null }) { Text("Generate Another") }
            }
        }
    )
}
