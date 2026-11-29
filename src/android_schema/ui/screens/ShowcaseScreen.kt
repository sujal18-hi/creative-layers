package com.creativelayers.catalogue.ui.screens

import android.app.Activity
import android.view.WindowManager
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Store
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import coil.request.ImageRequest
import com.creativelayers.catalogue.R
import com.creativelayers.catalogue.data.db.entity.BusinessProfile
import com.creativelayers.catalogue.data.db.entity.Category
import com.creativelayers.catalogue.data.db.relation.ProductWithImages
import com.creativelayers.catalogue.util.WhatsAppShareHelper
import com.creativelayers.catalogue.util.formatProductId
import java.io.File
import kotlin.math.abs
import kotlin.math.roundToInt

/**
 * Full-screen Customer Showcase Mode:
 * - Keeps screen awake via FLAG_KEEP_SCREEN_ON
 * - Blocks system Back navigation so customers cannot return to admin screens
 * - Hides all edit, delete, cart, order notes, PDF, profile & settings controls
 * - Search + section chips + large swipeable image cards remain active
 * - Exiting requires long-pressing the business logo + confirming
 */
@OptIn(ExperimentalMaterial3Api::class, ExperimentalFoundationApi::class)
@Composable
fun ShowcaseScreen(
    products: List<ProductWithImages>,
    categories: List<Category>,
    businessProfile: BusinessProfile?,
    onExitConfirmed: () -> Unit
) {
    val context = LocalContext.current
    val focusManager = LocalFocusManager.current
    val keyboardController = LocalSoftwareKeyboardController.current
    val haptics = LocalHapticFeedback.current
    val density = LocalDensity.current

    var searchQuery by remember { mutableStateOf("") }
    var selectedCategoryId by remember { mutableStateOf<Long?>(null) } // null = All, -1L = Uncategorized
    var showExitConfirmDialog by remember { mutableStateOf(false) }

    // Scroll state & scroll-away header logic
    val listState = rememberLazyListState()
    var headerHeightPx by remember { mutableFloatStateOf(0f) }
    var headerOffsetPx by remember { mutableFloatStateOf(0f) }

    val nestedScrollConnection = remember {
        object : NestedScrollConnection {
            override fun onPreScroll(available: Offset, source: NestedScrollSource): Offset {
                if (abs(available.y) > 2f) {
                    focusManager.clearFocus()
                    keyboardController?.hide()
                }
                val delta = available.y
                val newOffset = headerOffsetPx + delta
                val maxOffset = -headerHeightPx
                headerOffsetPx = if (headerHeightPx > 0f) {
                    newOffset.coerceIn(maxOffset, 0f)
                } else 0f
                return Offset.Zero
            }
        }
    }

    // If at top of list, ensure header is fully visible
    LaunchedEffect(listState.firstVisibleItemIndex, listState.firstVisibleItemScrollOffset) {
        if (listState.firstVisibleItemIndex == 0 && listState.firstVisibleItemScrollOffset == 0) {
            headerOffsetPx = 0f
        }
    }

    // Keep screen awake while Showcase mode is active
    DisposableEffect(Unit) {
        val window = (context as? Activity)?.window
        window?.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        onDispose {
            window?.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
    }

    // Pressing back while the search has text clears it first; otherwise consume to stay in Showcase mode
    BackHandler(enabled = true) {
        if (searchQuery.isNotEmpty()) {
            searchQuery = ""
            focusManager.clearFocus()
            keyboardController?.hide()
        }
    }

    val filteredProducts = remember(products, searchQuery, selectedCategoryId) {
        val q = searchQuery.trim()
        products.filter { item ->
            val formattedId = if (item.product.productNumber > 0) formatProductId(item.product.productNumber) else ""
            val matchesSearch = q.isEmpty() ||
                item.product.name.contains(q, ignoreCase = true) ||
                item.product.caption.contains(q, ignoreCase = true) ||
                formattedId.contains(q, ignoreCase = true)
            val matchesCategory = when (selectedCategoryId) {
                null -> true
                -1L -> item.product.categoryId == null
                else -> item.product.categoryId == selectedCategoryId
            }
            matchesSearch && matchesCategory
        }
    }

    val brandName = businessProfile?.name?.takeIf { it.isNotBlank() } ?: stringResource(R.string.app_name)
    val hasUncategorized = remember(products) { products.any { it.product.categoryId == null } }
    val headerHeightDp = with(density) { headerHeightPx.toDp() }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .nestedScroll(nestedScrollConnection)
    ) {
        // Row 4: Products list
        if (filteredProducts.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(top = headerHeightDp.coerceAtLeast(130.dp) + 16.dp, start = 16.dp, end = 16.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = if (searchQuery.isNotBlank() || selectedCategoryId != null) {
                        stringResource(R.string.empty_search_message)
                    } else {
                        stringResource(R.string.empty_catalogue_message)
                    },
                    style = MaterialTheme.typography.bodyLarge
                )
            }
        } else {
            LazyColumn(
                state = listState,
                contentPadding = PaddingValues(
                    top = headerHeightDp.coerceAtLeast(130.dp) + 6.dp,
                    bottom = 24.dp,
                    start = 16.dp,
                    end = 16.dp
                ),
                verticalArrangement = Arrangement.spacedBy(18.dp),
                modifier = Modifier.fillMaxSize()
            ) {
                items(filteredProducts, key = { it.product.id }) { item ->
                    ShowcaseProductCard(item = item)
                }
            }
        }

        // Showcase Header (Rows 1 to 3)
        Surface(
            color = MaterialTheme.colorScheme.background,
            tonalElevation = 2.dp,
            shadowElevation = 2.dp,
            modifier = Modifier
                .fillMaxWidth()
                .align(Alignment.TopCenter)
                .onGloballyPositioned { coordinates ->
                    headerHeightPx = coordinates.size.height.toFloat()
                }
                .offset { IntOffset(x = 0, y = headerOffsetPx.roundToInt()) }
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .statusBarsPadding()
                    .padding(bottom = 6.dp)
            ) {
                // Row 1: Business logo (40dp circular with hold to exit), "Creative Layers" (20sp semi-bold, dark). No edit, cart, or settings controls.
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(start = 16.dp, end = 16.dp, top = 8.dp, bottom = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .background(Color(0xFF1E6FEB))
                            .combinedClickable(
                                onClick = {},
                                onLongClick = {
                                    haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                                    showExitConfirmDialog = true
                                }
                            ),
                        contentAlignment = Alignment.Center
                    ) {
                        val logoPath = businessProfile?.logoPath
                        if (!logoPath.isNullOrBlank()) {
                            val logoRequest = remember(logoPath) {
                                ImageRequest.Builder(context)
                                    .data(File(logoPath))
                                    .size(160, 160)
                                    .crossfade(true)
                                    .build()
                            }
                            AsyncImage(
                                model = logoRequest,
                                contentDescription = stringResource(R.string.showcase_logo_cd, brandName),
                                modifier = Modifier.fillMaxSize(),
                                contentScale = ContentScale.Crop
                            )
                        } else {
                            Icon(
                                imageVector = Icons.Default.Store,
                                contentDescription = stringResource(R.string.showcase_logo_cd, brandName),
                                tint = Color.White,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                    }

                    Text(
                        text = brandName,
                        fontSize = 20.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = MaterialTheme.colorScheme.onSurface,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f)
                    )
                }

                // Row 2: Full-width search bar directly below Row 1 (16dp horiz padding, 48dp height, 24dp rounded corners, light blue-grey fill)
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 4.dp)
                        .height(48.dp)
                        .clip(RoundedCornerShape(24.dp))
                        .background(Color(0xFFE8EEF5)),
                    contentAlignment = Alignment.CenterStart
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(horizontal = 14.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = Icons.Default.Search,
                            contentDescription = stringResource(R.string.cd_search_icon),
                            tint = Color(0xFF64748B),
                            modifier = Modifier.size(20.dp)
                        )
                        Spacer(Modifier.width(8.dp))
                        BasicTextField(
                            value = searchQuery,
                            onValueChange = { searchQuery = it },
                            singleLine = true,
                            textStyle = TextStyle(
                                fontSize = 15.sp,
                                fontWeight = FontWeight.Normal,
                                color = Color(0xFF0F172A)
                            ),
                            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                            keyboardActions = KeyboardActions(
                                onSearch = {
                                    focusManager.clearFocus()
                                    keyboardController?.hide()
                                }
                            ),
                            modifier = Modifier.weight(1f),
                            decorationBox = { innerTextField ->
                                if (searchQuery.isEmpty()) {
                                    Text(
                                        text = stringResource(R.string.search_catalogue_hint),
                                        fontSize = 15.sp,
                                        color = Color(0xFF64748B),
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                                innerTextField()
                            }
                        )
                        if (searchQuery.isNotEmpty()) {
                            IconButton(
                                onClick = {
                                    searchQuery = ""
                                    focusManager.clearFocus()
                                    keyboardController?.hide()
                                },
                                modifier = Modifier.size(48.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.Close,
                                    contentDescription = stringResource(R.string.cd_clear_search),
                                    tint = Color(0xFF64748B),
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }
                    }
                }

                // Row 3: Section chips (All + categories), horizontally scrollable
                LazyRow(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 2.dp),
                    contentPadding = PaddingValues(horizontal = 16.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    item(key = "filter_all") {
                        FilterChip(
                            selected = selectedCategoryId == null,
                            onClick = { selectedCategoryId = null },
                            label = { Text(stringResource(R.string.filter_all)) }
                        )
                    }
                    items(categories, key = { it.id }) { cat ->
                        FilterChip(
                            selected = selectedCategoryId == cat.id,
                            onClick = { selectedCategoryId = cat.id },
                            label = { Text(cat.name) }
                        )
                    }
                    if (hasUncategorized) {
                        item(key = "filter_uncategorized") {
                            FilterChip(
                                selected = selectedCategoryId == -1L,
                                onClick = { selectedCategoryId = -1L },
                                label = { Text(stringResource(R.string.filter_uncategorized)) }
                            )
                        }
                    }
                }
            }
        }
    }

    if (showExitConfirmDialog) {
        AlertDialog(
            onDismissRequest = { showExitConfirmDialog = false },
            title = { Text(stringResource(R.string.showcase_exit_title)) },
            text = {
                Text(stringResource(R.string.showcase_exit_message))
            },
            confirmButton = {
                Button(onClick = {
                    showExitConfirmDialog = false
                    onExitConfirmed()
                }) {
                    Text(stringResource(R.string.showcase_exit_confirm))
                }
            },
            dismissButton = {
                TextButton(onClick = { showExitConfirmDialog = false }) {
                    Text(stringResource(R.string.showcase_stay))
                }
            }
        )
    }
}

@Composable
private fun ShowcaseProductCard(item: ProductWithImages) {
    val images = remember(item.images) { item.images.sortedBy { it.position } }
    val pagerState = rememberPagerState(pageCount = { images.size.coerceAtLeast(1) })

    ElevatedCard(
        shape = RoundedCornerShape(24.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column {
            // Large swipeable image gallery
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(280.dp)
                    .background(MaterialTheme.colorScheme.surfaceVariant)
            ) {
                HorizontalPager(state = pagerState, modifier = Modifier.fillMaxSize()) { page ->
                    val path = images.getOrNull(page)?.filePath
                    if (path != null) {
                        AsyncImage(
                            model = File(path),
                            contentDescription = item.product.name,
                            modifier = Modifier.fillMaxSize(),
                            contentScale = ContentScale.Crop
                        )
                    }
                }

                if (images.size > 1) {
                    Row(
                        modifier = Modifier
                            .align(Alignment.BottomCenter)
                            .padding(bottom = 12.dp),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        repeat(images.size) { idx ->
                            Box(
                                modifier = Modifier
                                    .size(if (pagerState.currentPage == idx) 10.dp else 7.dp)
                                    .clip(CircleShape)
                                    .background(
                                        if (pagerState.currentPage == idx) Color(0xFF1E6FEB)
                                        else Color.White.copy(alpha = 0.65f)
                                    )
                            )
                        }
                    }
                }
            }

            Column(
                modifier = Modifier.padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    if (item.product.productNumber > 0) {
                        SuggestionChip(
                            onClick = {},
                            enabled = false,
                            label = {
                                Text(
                                    text = formatProductId(item.product.productNumber),
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        )
                    }
                    AssistChip(
                        onClick = {},
                        label = { Text(item.category?.name ?: stringResource(R.string.filter_uncategorized)) }
                    )
                }
                Text(
                    text = item.product.name,
                    style = MaterialTheme.typography.headlineSmall,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    text = WhatsAppShareHelper.formatIndianRupees(item.product.price),
                    style = MaterialTheme.typography.headlineSmall,
                    fontWeight = FontWeight.ExtraBold,
                    color = Color(0xFF1E6FEB)
                )
                if (item.product.caption.isNotBlank()) {
                    Text(
                        text = item.product.caption,
                        style = MaterialTheme.typography.bodyLarge,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }
}
