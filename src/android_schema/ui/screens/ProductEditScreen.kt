package com.creativelayers.catalogue.ui.screens

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.AddPhotoAlternate
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.creativelayers.catalogue.R
import com.creativelayers.catalogue.data.db.entity.Category
import com.creativelayers.catalogue.data.db.entity.Product
import com.creativelayers.catalogue.data.repository.ProductRepository
import com.creativelayers.catalogue.util.formatProductId
import kotlinx.coroutines.launch
import java.io.File

sealed interface EditableImageSlot {
    data class Stored(val filePath: String) : EditableImageSlot
    data class PendingUri(val uri: Uri) : EditableImageSlot
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProductEditScreen(
    productId: Long?,
    productRepository: ProductRepository,
    categories: List<Category>,
    onAddCategory: (String) -> Unit,
    onSaved: (String) -> Unit,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var isLoading by remember(productId) { mutableStateOf(productId != null) }
    var existingProduct by remember(productId) { mutableStateOf<Product?>(null) }
    val nextProductNumber by productRepository.observeNextProductNumber().collectAsState(initial = 1)

    var name by remember { mutableStateOf("") }
    var caption by remember { mutableStateOf("") }
    var priceInput by remember { mutableStateOf("") }
    var selectedCategoryId by remember { mutableStateOf<Long?>(null) }
    var imageSlots by remember { mutableStateOf<List<EditableImageSlot>>(emptyList()) }
    var removedStoredPaths by remember { mutableStateOf<List<String>>(emptyList()) }

    var nameError by remember { mutableStateOf<String?>(null) }
    var priceError by remember { mutableStateOf<String?>(null) }
    var isSaving by remember { mutableStateOf(false) }

    LaunchedEffect(productId) {
        if (productId != null) {
            isLoading = true
            val loaded = productRepository.getProductById(productId)
            if (loaded != null) {
                existingProduct = loaded.product
                name = loaded.product.name
                caption = loaded.product.caption
                priceInput = loaded.product.price.toLong().toString()
                selectedCategoryId = loaded.product.categoryId
                imageSlots = loaded.images
                    .sortedBy { it.position }
                    .map { EditableImageSlot.Stored(it.filePath) }
            }
            isLoading = false
        }
    }

    val photoPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickMultipleVisualMedia(maxItems = 5)
    ) { uris: List<Uri> ->
        if (uris.isEmpty()) return@rememberLauncherForActivityResult
        if (imageSlots.size >= 5) {
            return@rememberLauncherForActivityResult
        }
        val remaining = (5 - imageSlots.size).coerceAtLeast(0)
        val additions = uris.take(remaining).map { EditableImageSlot.PendingUri(it) }
        imageSlots = imageSlots + additions
    }

    val onPerformSave: () -> Unit = {
        if (!isSaving) {
            val trimmedName = name.trim()
            val parsedPrice = priceInput.trim().toDoubleOrNull()
            nameError = if (trimmedName.isEmpty()) "Product name is required." else null
            priceError = if (parsedPrice == null || parsedPrice <= 0.0) "Enter a valid price." else null
            if (nameError == null && priceError == null) {
                isSaving = true
                scope.launch {
                    val existingPaths = imageSlots.filterIsInstance<EditableImageSlot.Stored>().map { it.filePath }
                    val pendingStreams = imageSlots.filterIsInstance<EditableImageSlot.PendingUri>()
                        .mapNotNull { context.contentResolver.openInputStream(it.uri) }

                    val productModel = (existingProduct ?: Product(
                        name = trimmedName,
                        caption = caption.trim(),
                        price = parsedPrice!!,
                        categoryId = selectedCategoryId
                    )).copy(
                        name = trimmedName,
                        caption = caption.trim(),
                        price = parsedPrice!!,
                        categoryId = selectedCategoryId
                    )

                    try {
                        productRepository.saveEditedProduct(
                            product = productModel,
                            orderedExistingPaths = existingPaths,
                            newImageStreams = pendingStreams,
                            removedPathsToDeleteAfterSave = removedStoredPaths
                        )
                    } finally {
                        pendingStreams.forEach { runCatching { it.close() } }
                    }
                    isSaving = false
                    onSaved(if (productId == null) "Product added" else "Product updated")
                }
            }
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(if (productId == null) "Add Product" else "Edit Product") },
                navigationIcon = {
                    IconButton(onClick = onBack, modifier = Modifier.size(48.dp)) {
                        Icon(
                            Icons.AutoMirrored.Filled.ArrowBack,
                            contentDescription = stringResource(R.string.cd_navigate_back)
                        )
                    }
                }
            )
        },
        bottomBar = {
            Surface(
                tonalElevation = 3.dp,
                shadowElevation = 8.dp,
                modifier = Modifier
                    .fillMaxWidth()
                    .navigationBarsPadding()
                    .imePadding()
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 12.dp)
                ) {
                    Button(
                        enabled = !isSaving,
                        onClick = onPerformSave,
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 48.dp),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        if (isSaving) {
                            CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
                            Spacer(Modifier.width(8.dp))
                        }
                        Text(if (isSaving) stringResource(R.string.profile_saving) else "Save Product")
                    }
                }
            }
        }
    ) { padding ->
        if (isLoading) {
            Box(modifier = Modifier.padding(padding).fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator()
            }
            return@Scaffold
        }

        Column(
            modifier = Modifier
                .padding(padding)
                .fillMaxSize()
                .imePadding()
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Multiple Images Picker Row (max 10)
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Product Images (${imageSlots.size}/5)",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold
                )
                OutlinedButton(
                    enabled = imageSlots.size < 5 && !isSaving,
                    onClick = {
                        photoPickerLauncher.launch(
                            PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                        )
                    }
                ) {
                    Icon(Icons.Default.AddPhotoAlternate, contentDescription = "Pick product photos")
                    Spacer(Modifier.width(6.dp))
                    Text(if (imageSlots.size >= 5) "Limit Reached (5/5)" else "Add Photos")
                }
            }

            if (imageSlots.isNotEmpty()) {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    itemsIndexed(imageSlots) { index, slot ->
                        Box(
                            modifier = Modifier
                                .size(96.dp)
                                .clip(RoundedCornerShape(14.dp))
                                .background(MaterialTheme.colorScheme.surfaceVariant)
                                .clickable {
                                    // Tap non-cover image to promote it to Cover (index 0)
                                    if (index > 0) {
                                        val mutable = imageSlots.toMutableList()
                                        val promoted = mutable.removeAt(index)
                                        mutable.add(0, promoted)
                                        imageSlots = mutable
                                    }
                                }
                        ) {
                            AsyncImage(
                                model = when (slot) {
                                    is EditableImageSlot.Stored -> File(slot.filePath)
                                    is EditableImageSlot.PendingUri -> slot.uri
                                },
                                contentDescription = "Product photo ${index + 1}",
                                modifier = Modifier.fillMaxSize(),
                                contentScale = ContentScale.Crop
                            )
                            if (index == 0) {
                                Icon(
                                    imageVector = Icons.Default.Star,
                                    contentDescription = "Cover photo",
                                    tint = Color(0xFFFACC15),
                                    modifier = Modifier
                                        .align(Alignment.BottomStart)
                                        .padding(6.dp)
                                        .size(18.dp)
                                )
                            }
                            IconButton(
                                onClick = {
                                    if (slot is EditableImageSlot.Stored) {
                                        // Defer file deletion until Save commits
                                        removedStoredPaths = removedStoredPaths + slot.filePath
                                    }
                                    imageSlots = imageSlots.filterIndexed { i, _ -> i != index }
                                },
                                modifier = Modifier
                                    .align(Alignment.TopEnd)
                                    .padding(4.dp)
                                    .size(24.dp)
                                    .clip(CircleShape)
                                    .background(Color.Black.copy(alpha = 0.65f))
                            ) {
                                Icon(
                                    Icons.Default.Close,
                                    contentDescription = "Remove image",
                                    tint = Color.White,
                                    modifier = Modifier.size(14.dp)
                                )
                            }
                        }
                    }
                }
            }

            OutlinedTextField(
                value = existingProduct?.productNumber?.takeIf { it > 0 }?.let { formatProductId(it) }
                    ?: "Auto-assigned (${formatProductId(nextProductNumber)})",
                onValueChange = {},
                readOnly = true,
                enabled = false,
                label = { Text("Product ID (Read-only)") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(14.dp)
            )

            OutlinedTextField(
                value = name,
                onValueChange = {
                    name = it
                    nameError = null
                },
                label = { Text("Product Name *") },
                isError = nameError != null,
                supportingText = nameError?.let { { Text(it) } },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(14.dp)
            )

            OutlinedTextField(
                value = priceInput,
                onValueChange = {
                    priceInput = it
                    priceError = null
                },
                label = { Text("Price in ₹ *") },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                isError = priceError != null,
                supportingText = priceError?.let { { Text(it) } },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(14.dp)
            )

            OutlinedTextField(
                value = caption,
                onValueChange = { caption = it },
                label = { Text("Caption") },
                minLines = 3,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(14.dp)
            )

            // Section selector chips
            Text("Section", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                item {
                    FilterChip(
                        selected = selectedCategoryId == null,
                        onClick = { selectedCategoryId = null },
                        label = { Text(stringResource(R.string.filter_uncategorized)) }
                    )
                }
                items(categories.size) { idx ->
                    val cat = categories[idx]
                    FilterChip(
                        selected = selectedCategoryId == cat.id,
                        onClick = { selectedCategoryId = cat.id },
                        label = { Text(cat.name) }
                    )
                }
            }

            Spacer(Modifier.height(16.dp))
        }
    }
}
