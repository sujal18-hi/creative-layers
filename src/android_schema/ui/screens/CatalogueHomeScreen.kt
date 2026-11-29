package com.creativelayers.catalogue.ui.screens

import android.app.Activity
import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.grid.rememberLazyGridState
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ViewList
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.GridView
import androidx.compose.material.icons.filled.Image
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Store
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFocusManager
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
import com.creativelayers.catalogue.ui.viewmodel.HomeViewModel
import com.creativelayers.catalogue.ui.viewmodel.UiState
import com.creativelayers.catalogue.util.WhatsAppShareHelper
import com.creativelayers.catalogue.util.formatProductId
import java.io.File
import kotlin.math.roundToInt

@Composable
fun CatalogueHomeScreen(
    viewModel: HomeViewModel,
    businessProfile: BusinessProfile? = null,
    categories: List<Category> = emptyList(),
    onProductClick: (Long) -> Unit,
    onAddClick: () -> Unit
) {
    val context = LocalContext.current
    val focusManager = LocalFocusManager.current
    val keyboardController = LocalSoftwareKeyboardController.current
    val density = LocalDensity.current

    var isGridView by rememberSaveable { mutableStateOf(true) }
    val gridState = rememberLazyGridState()
    val listState = rememberLazyListState()

    val uiState by viewModel.uiState.collectAsState()
    val searchQuery by viewModel.searchQuery.collectAsState()
    val selectedCategoryId by viewModel.selectedCategoryId.collectAsState()
    val brandName = businessProfile?.name?.takeIf { it.isNotBlank() } ?: stringResource(R.string.app_name)

    // Pressing back while search has text clears it first
    BackHandler(enabled = searchQuery.isNotEmpty()) {
        viewModel.setSearchQuery("")
    }

    // Back press on the dashboard exits the app when search is empty
    BackHandler(enabled = searchQuery.isEmpty()) {
        (context as? Activity)?.finish()
    }

    // Header scroll-away on scroll down, slide back on scroll up
    var headerHeightPx by remember { mutableFloatStateOf(0f) }
    var headerOffsetPx by remember { mutableFloatStateOf(0f) }

    val nestedScrollConnection = remember {
        object : NestedScrollConnection {
            override fun onPreScroll(available: Offset, source: NestedScrollSource): Offset {
                // Dismiss keyboard on scroll
                if (kotlin.math.abs(available.y) > 2f) {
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
    LaunchedEffect(gridState.firstVisibleItemIndex, gridState.firstVisibleItemScrollOffset) {
        if (gridState.firstVisibleItemIndex == 0 && gridState.firstVisibleItemScrollOffset == 0) {
            headerOffsetPx = 0f
        }
    }
    LaunchedEffect(listState.firstVisibleItemIndex, listState.firstVisibleItemScrollOffset) {
        if (listState.firstVisibleItemIndex == 0 && listState.firstVisibleItemScrollOffset == 0) {
            headerOffsetPx = 0f
        }
    }

    Scaffold(
        floatingActionButton = {
            FloatingActionButton(onClick = onAddClick) {
                Icon(Icons.Default.Add, contentDescription = stringResource(R.string.cd_add_product))
            }
        }
    ) { padding ->
        val headerHeightDp = with(density) { headerHeightPx.toDp() }

        Box(
            modifier = Modifier
                .padding(padding)
                .fillMaxSize()
                .nestedScroll(nestedScrollConnection)
        ) {
            // Row 4: Products Grid or List
            when (val state = uiState) {
                is UiState.Loading -> {
                    CircularProgressIndicator(modifier = Modifier.align(Alignment.Center))
                }
                is UiState.Error -> {
                    Text(
                        text = state.message,
                        color = MaterialTheme.colorScheme.error,
                        modifier = Modifier
                            .align(Alignment.Center)
                            .padding(24.dp)
                    )
                }
                is UiState.Success -> {
                    val products = state.data
                    if (products.isEmpty()) {
                        Text(
                            text = if (searchQuery.isNotBlank() || selectedCategoryId != null) {
                                stringResource(R.string.empty_search_message)
                            } else {
                                stringResource(R.string.empty_catalogue_message)
                            },
                            modifier = Modifier
                                .align(Alignment.Center)
                                .padding(24.dp),
                            style = MaterialTheme.typography.bodyMedium
                        )
                    } else {
                        AnimatedContent(targetState = isGridView, label = "view_mode") { grid ->
                            if (grid) {
                                LazyVerticalGrid(
                                    state = gridState,
                                    columns = GridCells.Fixed(2),
                                    contentPadding = PaddingValues(
                                        top = headerHeightDp.coerceAtLeast(130.dp) + 6.dp,
                                        bottom = 88.dp,
                                        start = 16.dp,
                                        end = 16.dp
                                    ),
                                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                                    verticalArrangement = Arrangement.spacedBy(12.dp),
                                    modifier = Modifier.fillMaxSize()
                                ) {
                                    items(
                                        items = products,
                                        key = { it.product.id },
                                        contentType = { "product_grid_card" }
                                    ) { item ->
                                        ProductGridCard(
                                            item = item,
                                            onClick = { onProductClick(item.product.id) }
                                        )
                                    }
                                }
                            } else {
                                LazyColumn(
                                    state = listState,
                                    contentPadding = PaddingValues(
                                        top = headerHeightDp.coerceAtLeast(130.dp) + 6.dp,
                                        bottom = 88.dp,
                                        start = 16.dp,
                                        end = 16.dp
                                    ),
                                    verticalArrangement = Arrangement.spacedBy(12.dp),
                                    modifier = Modifier.fillMaxSize()
                                ) {
                                    items(
                                        items = products,
                                        key = { it.product.id },
                                        contentType = { "product_list_row" }
                                    ) { item ->
                                        ProductListRow(
                                            item = item,
                                            onClick = { onProductClick(item.product.id) }
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // Dashboard Header (Rows 1 to 3)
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
                    // Row 1: Business logo (40dp circular), "Creative Layers" (20sp semi-bold, dark), Grid/list toggle at right end. No search icon.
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
                                .background(Color(0xFF1E6FEB)),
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
                                    contentDescription = stringResource(R.string.cd_business_logo),
                                    modifier = Modifier.fillMaxSize(),
                                    contentScale = ContentScale.Crop
                                )
                            } else {
                                Icon(
                                    imageVector = Icons.Default.Store,
                                    contentDescription = stringResource(R.string.cd_business_logo),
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

                        IconButton(
                            onClick = { isGridView = !isGridView },
                            modifier = Modifier.size(48.dp)
                        ) {
                            Icon(
                                imageVector = if (isGridView) Icons.AutoMirrored.Filled.ViewList else Icons.Default.GridView,
                                contentDescription = stringResource(R.string.cd_toggle_view),
                                tint = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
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
                                onValueChange = viewModel::setSearchQuery,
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
                                        viewModel.setSearchQuery("")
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
                                onClick = { viewModel.setSelectedCategory(null) },
                                label = { Text(stringResource(R.string.filter_all)) }
                            )
                        }
                        items(categories, key = { it.id }) { cat ->
                            FilterChip(
                                selected = selectedCategoryId == cat.id,
                                onClick = { viewModel.setSelectedCategory(cat.id) },
                                label = { Text(cat.name) }
                            )
                        }
                        item(key = "filter_uncategorized") {
                            FilterChip(
                                selected = selectedCategoryId == -1L,
                                onClick = { viewModel.setSelectedCategory(-1L) },
                                label = { Text(stringResource(R.string.filter_uncategorized)) }
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ProductGridCard(
    item: ProductWithImages,
    onClick: () -> Unit
) {
    val context = LocalContext.current
    val coverPath = remember(item.images) {
        item.images.minByOrNull { it.position }?.filePath
    }
    val thumbnailRequest = remember(coverPath) {
        coverPath?.let { path ->
            ImageRequest.Builder(context)
                .data(File(path))
                .size(400, 400)
                .crossfade(true)
                .build()
        }
    }

    Card(
        shape = RoundedCornerShape(16.dp),
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
    ) {
        Column {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(1f)
                    .background(MaterialTheme.colorScheme.surfaceVariant),
                contentAlignment = Alignment.Center
            ) {
                if (thumbnailRequest != null) {
                    AsyncImage(
                        model = thumbnailRequest,
                        contentDescription = item.product.name,
                        modifier = Modifier.fillMaxSize(),
                        contentScale = ContentScale.Crop
                    )
                } else {
                    Icon(
                        imageVector = Icons.Default.Image,
                        contentDescription = item.product.name,
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(36.dp)
                    )
                }
            }
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                if (item.product.productNumber > 0) {
                    Text(
                        text = formatProductId(item.product.productNumber),
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.SemiBold,
                        color = Color(0xFF1E6FEB),
                        maxLines = 1
                    )
                }
                Text(
                    text = item.product.name,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.SemiBold,
                    minLines = 2,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = WhatsAppShareHelper.formatIndianRupees(item.product.price),
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFF1E6FEB),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }
}

@Composable
private fun ProductListRow(
    item: ProductWithImages,
    onClick: () -> Unit
) {
    val context = LocalContext.current
    val coverPath = remember(item.images) {
        item.images.minByOrNull { it.position }?.filePath
    }
    val thumbnailRequest = remember(coverPath) {
        coverPath?.let { path ->
            ImageRequest.Builder(context)
                .data(File(path))
                .size(200, 200)
                .crossfade(true)
                .build()
        }
    }

    Card(
        shape = RoundedCornerShape(16.dp),
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(76.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(MaterialTheme.colorScheme.surfaceVariant),
                contentAlignment = Alignment.Center
            ) {
                if (thumbnailRequest != null) {
                    AsyncImage(
                        model = thumbnailRequest,
                        contentDescription = item.product.name,
                        modifier = Modifier.fillMaxSize(),
                        contentScale = ContentScale.Crop
                    )
                } else {
                    Icon(
                        imageVector = Icons.Default.Image,
                        contentDescription = item.product.name,
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(28.dp)
                    )
                }
            }
            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(3.dp)
            ) {
                if (item.product.productNumber > 0) {
                    Text(
                        text = formatProductId(item.product.productNumber),
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.SemiBold,
                        color = Color(0xFF1E6FEB),
                        maxLines = 1
                    )
                }
                Text(
                    text = item.product.name,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = WhatsAppShareHelper.formatIndianRupees(item.product.price),
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFF1E6FEB),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }
}
