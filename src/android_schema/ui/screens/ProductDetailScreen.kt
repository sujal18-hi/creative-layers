package com.creativelayers.catalogue.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.rememberTransformableState
import androidx.compose.foundation.gestures.transformable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Image
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import coil.request.ImageRequest
import coil.size.Size
import com.creativelayers.catalogue.R
import com.creativelayers.catalogue.data.db.entity.BusinessProfile
import com.creativelayers.catalogue.data.db.relation.ProductWithImages
import com.creativelayers.catalogue.ui.components.ProductShareCoordinator
import com.creativelayers.catalogue.util.WhatsAppShareHelper
import com.creativelayers.catalogue.util.formatProductId
import kotlinx.coroutines.launch
import java.io.File

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProductDetailScreen(
    productWithImages: ProductWithImages?,
    businessProfile: BusinessProfile?,
    isLoading: Boolean = false,
    onBack: () -> Unit,
    onEdit: (Long) -> Unit,
    onDelete: (ProductWithImages) -> Unit,
    onAddToOrderNote: (ProductWithImages) -> Unit
) {
    val context = LocalContext.current
    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    var showShareDialog by remember { mutableStateOf(false) }
    var showDeleteConfirm by remember { mutableStateOf(false) }
    var isFullScreenViewerOpen by rememberSaveable { mutableStateOf(false) }
    var viewerInitialPage by rememberSaveable { mutableIntStateOf(0) }

    val addedSnackbarLabel = stringResource(R.string.added_to_order_note_snackbar)
    val sortedImages = remember(productWithImages?.images) {
        productWithImages?.images?.sortedBy { it.position }.orEmpty()
    }
    val productIdLabel = remember(productWithImages?.product?.productNumber) {
        val number = productWithImages?.product?.productNumber ?: 0
        if (number > 0) formatProductId(number) else null
    }

    Scaffold(
        snackbarHost = { SnackbarHost(snackbarHostState) },
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        text = productIdLabel ?: stringResource(R.string.product_fallback_title),
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                },
                navigationIcon = {
                    IconButton(onClick = onBack, modifier = Modifier.size(48.dp)) {
                        Icon(
                            Icons.AutoMirrored.Filled.ArrowBack,
                            contentDescription = stringResource(R.string.cd_navigate_back)
                        )
                    }
                },
                actions = {
                    if (productWithImages != null) {
                        IconButton(onClick = { onEdit(productWithImages.product.id) }, modifier = Modifier.size(48.dp)) {
                            Icon(
                                Icons.Default.Edit,
                                contentDescription = stringResource(R.string.cd_edit_product)
                            )
                        }
                        IconButton(onClick = { showShareDialog = true }, modifier = Modifier.size(48.dp)) {
                            Icon(
                                Icons.Default.Share,
                                contentDescription = stringResource(R.string.cd_share_product)
                            )
                        }
                        IconButton(onClick = { showDeleteConfirm = true }, modifier = Modifier.size(48.dp)) {
                            Icon(
                                Icons.Default.Delete,
                                contentDescription = stringResource(R.string.cd_delete_product),
                                tint = Color(0xFFDC2626)
                            )
                        }
                    }
                }
            )
        },
        bottomBar = {
            if (!isLoading && productWithImages != null) {
                Surface(
                    tonalElevation = 3.dp,
                    shadowElevation = 8.dp
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .navigationBarsPadding()
                            .padding(horizontal = 16.dp, vertical = 12.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Button(
                            onClick = {
                                onAddToOrderNote(productWithImages)
                                scope.launch {
                                    snackbarHostState.showSnackbar(addedSnackbarLabel)
                                }
                            },
                            modifier = Modifier
                                .weight(1f)
                                .heightIn(min = 48.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF1E6FEB))
                        ) {
                            Icon(
                                Icons.Default.ShoppingCart,
                                contentDescription = stringResource(R.string.cd_add_to_order_note),
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(Modifier.width(8.dp))
                            Text(
                                text = stringResource(R.string.action_add_to_order_note),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        OutlinedButton(
                            onClick = { showShareDialog = true },
                            modifier = Modifier.heightIn(min = 48.dp)
                        ) {
                            Icon(
                                Icons.Default.Share,
                                contentDescription = stringResource(R.string.cd_share_product),
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(Modifier.width(8.dp))
                            Text(stringResource(R.string.action_share))
                        }
                    }
                }
            }
        }
    ) { padding ->
        if (isLoading) {
            Box(
                modifier = Modifier
                    .padding(padding)
                    .fillMaxSize(),
                contentAlignment = Alignment.Center
            ) {
                CircularProgressIndicator()
            }
            return@Scaffold
        }

        if (productWithImages == null) {
            Box(
                modifier = Modifier
                    .padding(padding)
                    .fillMaxSize(),
                contentAlignment = Alignment.Center
            ) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier.padding(24.dp)
                ) {
                    Text(
                        text = stringResource(R.string.product_not_found),
                        style = MaterialTheme.typography.titleMedium
                    )
                    Spacer(Modifier.height(12.dp))
                    Button(onClick = onBack) {
                        Text(stringResource(R.string.back_to_catalogue))
                    }
                }
            }
            return@Scaffold
        }

        val pagerState = rememberPagerState(pageCount = { sortedImages.size.coerceAtLeast(1) })
        val thumbnails = remember(sortedImages) { sortedImages.take(5) }

        Column(
            modifier = Modifier
                .padding(padding)
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
        ) {
            // 2. Full-width 4:3 image gallery on light background with ContentScale.Fit, dots & "2/5" counter
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(4f / 3f)
                    .background(Color(0xFFF3F6FA))
            ) {
                if (sortedImages.isEmpty()) {
                    Column(
                        modifier = Modifier.align(Alignment.Center),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Image,
                            contentDescription = stringResource(R.string.no_product_images),
                            tint = Color(0xFF94A3B8),
                            modifier = Modifier.size(48.dp)
                        )
                        Text(
                            text = stringResource(R.string.no_product_images),
                            style = MaterialTheme.typography.bodySmall,
                            color = Color(0xFF64748B)
                        )
                    }
                } else {
                    HorizontalPager(
                        state = pagerState,
                        modifier = Modifier.fillMaxSize()
                    ) { page ->
                        val imagePath = sortedImages[page].filePath
                        val fullResRequest = remember(imagePath) {
                            ImageRequest.Builder(context)
                                .data(File(imagePath))
                                .size(Size.ORIGINAL)
                                .crossfade(true)
                                .build()
                        }
                        AsyncImage(
                            model = fullResRequest,
                            contentDescription = productWithImages.product.name,
                            modifier = Modifier
                                .fillMaxSize()
                                .clickable {
                                    viewerInitialPage = pagerState.currentPage
                                    isFullScreenViewerOpen = true
                                },
                            contentScale = ContentScale.Fit
                        )
                    }

                    // Counter e.g. "2/5"
                    Surface(
                        color = Color.Black.copy(alpha = 0.65f),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .align(Alignment.TopEnd)
                            .padding(12.dp)
                    ) {
                        Text(
                            text = stringResource(
                                R.string.image_counter_format,
                                pagerState.currentPage + 1,
                                sortedImages.size
                            ),
                            color = Color.White,
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                        )
                    }

                    // Dot indicators
                    if (sortedImages.size > 1) {
                        Row(
                            modifier = Modifier
                                .align(Alignment.BottomCenter)
                                .padding(bottom = 12.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .background(Color.Black.copy(alpha = 0.35f))
                                .padding(horizontal = 10.dp, vertical = 6.dp),
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            repeat(sortedImages.size) { idx ->
                                Box(
                                    modifier = Modifier
                                        .size(if (pagerState.currentPage == idx) 9.dp else 6.dp)
                                        .clip(CircleShape)
                                        .background(
                                            if (pagerState.currentPage == idx) Color(0xFF1E6FEB)
                                            else Color.White.copy(alpha = 0.8f)
                                        )
                                )
                            }
                        }
                    }
                }
            }

            // 3. Row of up to 5 small thumbnails below the gallery
            if (thumbnails.isNotEmpty()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    thumbnails.forEachIndexed { index, img ->
                        val isSelected = pagerState.currentPage == index
                        val thumbRequest = remember(img.filePath) {
                            ImageRequest.Builder(context)
                                .data(File(img.filePath))
                                .size(180, 180)
                                .crossfade(true)
                                .build()
                        }
                        Box(
                            modifier = Modifier
                                .size(58.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(Color(0xFFF3F6FA))
                                .border(
                                    width = if (isSelected) 2.5.dp else 1.dp,
                                    color = if (isSelected) Color(0xFF1E6FEB) else MaterialTheme.colorScheme.outlineVariant,
                                    shape = RoundedCornerShape(10.dp)
                                )
                                .clickable {
                                    scope.launch {
                                        pagerState.animateScrollToPage(index)
                                    }
                                }
                        ) {
                            AsyncImage(
                                model = thumbRequest,
                                contentDescription = stringResource(R.string.cd_product_thumbnail, index + 1),
                                modifier = Modifier.fillMaxSize(),
                                contentScale = ContentScale.Crop
                            )
                        }
                    }
                }
            } else {
                Spacer(Modifier.height(16.dp))
            }

            // 5. Product name (large), price (large, blue), section chip, product ID, and full caption
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp)
                    .padding(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    text = productWithImages.product.name,
                    style = MaterialTheme.typography.headlineSmall,
                    fontWeight = FontWeight.Bold
                )

                Text(
                    text = WhatsAppShareHelper.formatIndianRupees(productWithImages.product.price),
                    style = MaterialTheme.typography.headlineMedium,
                    fontWeight = FontWeight.ExtraBold,
                    color = Color(0xFF1E6FEB)
                )

                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    AssistChip(
                        onClick = {},
                        label = {
                            Text(
                                productWithImages.category?.name
                                    ?: stringResource(R.string.filter_uncategorized)
                            )
                        }
                    )
                    if (productWithImages.product.productNumber > 0) {
                        SuggestionChip(
                            onClick = {},
                            enabled = false,
                            label = {
                                Text(
                                    text = formatProductId(productWithImages.product.productNumber),
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        )
                    }
                }

                if (productWithImages.product.caption.isNotBlank()) {
                    Text(
                        text = productWithImages.product.caption,
                        style = MaterialTheme.typography.bodyLarge,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }

    // 4. Full-screen image viewer with pinch-to-zoom, double-tap zoom, and swipe between images
    if (isFullScreenViewerOpen && sortedImages.isNotEmpty()) {
        FullScreenProductImageViewer(
            images = sortedImages.map { it.filePath },
            productName = productWithImages?.product?.name ?: stringResource(R.string.product_fallback_title),
            initialPage = viewerInitialPage.coerceIn(0, sortedImages.lastIndex),
            onDismiss = { isFullScreenViewerOpen = false }
        )
    }

    if (showShareDialog && productWithImages != null) {
        ProductShareCoordinator(
            context = context,
            productToShare = productWithImages,
            businessProfile = businessProfile,
            onDismiss = { showShareDialog = false },
            onResultMessage = { msg ->
                scope.launch { snackbarHostState.showSnackbar(msg) }
            }
        )
    }

    if (showDeleteConfirm && productWithImages != null) {
        val deleteTargetLabel = productIdLabel?.let {
            "$it - ${productWithImages.product.name}"
        } ?: productWithImages.product.name
        AlertDialog(
            onDismissRequest = { showDeleteConfirm = false },
            title = { Text(stringResource(R.string.delete_product_title, deleteTargetLabel)) },
            text = {
                Text(stringResource(R.string.delete_product_message))
            },
            confirmButton = {
                Button(
                    onClick = {
                        showDeleteConfirm = false
                        onDelete(productWithImages)
                    },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Color(0xFFDC2626),
                        contentColor = Color.White
                    )
                ) {
                    Text(stringResource(R.string.action_delete))
                }
            },
            dismissButton = {
                TextButton(onClick = { showDeleteConfirm = false }) {
                    Text(stringResource(R.string.action_cancel))
                }
            }
        )
    }
}

@Composable
private fun FullScreenProductImageViewer(
    images: List<String>,
    productName: String,
    initialPage: Int,
    onDismiss: () -> Unit
) {
    val context = LocalContext.current
    val pagerState = rememberPagerState(initialPage = initialPage, pageCount = { images.size })
    var currentScale by remember { mutableFloatStateOf(1f) }

    BackHandler(onBack = onDismiss)

    Surface(
        color = Color.Black,
        modifier = Modifier.fillMaxSize()
    ) {
        Box(modifier = Modifier.fillMaxSize()) {
            HorizontalPager(
                state = pagerState,
                userScrollEnabled = currentScale <= 1.05f,
                modifier = Modifier.fillMaxSize()
            ) { page ->
                var scale by remember(page) { mutableFloatStateOf(1f) }
                var offset by remember(page) { mutableStateOf(Offset.Zero) }
                val transformState = rememberTransformableState { zoomChange, panChange, _ ->
                    val nextScale = (scale * zoomChange).coerceIn(1f, 4f)
                    scale = nextScale
                    offset = if (nextScale > 1.01f) {
                        offset + panChange
                    } else {
                        Offset.Zero
                    }
                    if (pagerState.currentPage == page) {
                        currentScale = nextScale
                    }
                }

                LaunchedEffect(pagerState.currentPage) {
                    if (pagerState.currentPage != page) {
                        scale = 1f
                        offset = Offset.Zero
                    } else {
                        currentScale = scale
                    }
                }

                val fullResRequest = remember(images[page]) {
                    ImageRequest.Builder(context)
                        .data(File(images[page]))
                        .size(Size.ORIGINAL)
                        .crossfade(true)
                        .build()
                }

                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .pointerInput(page) {
                            detectTapGestures(
                                onDoubleTap = {
                                    if (scale > 1.2f) {
                                        scale = 1f
                                        offset = Offset.Zero
                                    } else {
                                        scale = 2.5f
                                    }
                                    currentScale = scale
                                }
                            )
                        }
                        .transformable(state = transformState),
                    contentAlignment = Alignment.Center
                ) {
                    AsyncImage(
                        model = fullResRequest,
                        contentDescription = productName,
                        contentScale = ContentScale.Fit,
                        modifier = Modifier
                            .fillMaxSize()
                            .graphicsLayer(
                                scaleX = scale,
                                scaleY = scale,
                                translationX = offset.x,
                                translationY = offset.y
                            )
                    )
                }
            }

            // Top overlay with counter and close button
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .statusBarsPadding()
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Surface(
                    color = Color.Black.copy(alpha = 0.6f),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Text(
                        text = stringResource(
                            R.string.image_counter_format,
                            pagerState.currentPage + 1,
                            images.size
                        ),
                        color = Color.White,
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                    )
                }

                IconButton(
                    onClick = onDismiss,
                    modifier = Modifier
                        .clip(CircleShape)
                        .background(Color.Black.copy(alpha = 0.6f))
                ) {
                    Icon(
                        imageVector = Icons.Default.Close,
                        contentDescription = stringResource(R.string.cd_close_image_viewer),
                        tint = Color.White
                    )
                }
            }
        }
    }
}
