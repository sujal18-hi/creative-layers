package com.creativelayers.catalogue.navigation

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Category
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.GridView
import androidx.compose.material.icons.filled.Store
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.navArgument
import com.creativelayers.catalogue.R
import com.creativelayers.catalogue.di.AppContainer
import com.creativelayers.catalogue.ui.screens.CatalogueHomeScreen
import com.creativelayers.catalogue.ui.screens.CategoriesScreen
import com.creativelayers.catalogue.ui.screens.DraftOrderScreen
import com.creativelayers.catalogue.ui.screens.NoteEditScreen
import com.creativelayers.catalogue.ui.screens.OrderNotesScreen
import com.creativelayers.catalogue.ui.screens.ProductDetailScreen
import com.creativelayers.catalogue.ui.screens.ProductEditScreen
import com.creativelayers.catalogue.ui.screens.ProfileScreen
import com.creativelayers.catalogue.ui.screens.ShowcaseScreen
import com.creativelayers.catalogue.ui.viewmodel.CategoryViewModel
import com.creativelayers.catalogue.ui.viewmodel.CategoryViewModelFactory
import com.creativelayers.catalogue.ui.viewmodel.DraftOrderViewModel
import com.creativelayers.catalogue.ui.viewmodel.DraftOrderViewModelFactory
import com.creativelayers.catalogue.ui.viewmodel.HomeViewModel
import com.creativelayers.catalogue.ui.viewmodel.HomeViewModelFactory
import com.creativelayers.catalogue.ui.viewmodel.NoteEditViewModel
import com.creativelayers.catalogue.ui.viewmodel.NoteEditViewModelFactory
import com.creativelayers.catalogue.ui.viewmodel.OrderNotesViewModel
import com.creativelayers.catalogue.ui.viewmodel.OrderNotesViewModelFactory
import com.creativelayers.catalogue.ui.viewmodel.ProfileViewModel
import com.creativelayers.catalogue.ui.viewmodel.ProfileViewModelFactory
import com.creativelayers.catalogue.ui.viewmodel.UiState
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch

sealed class Screen(val route: String) {
    data object Catalogue : Screen("catalogue")
    data object Notes : Screen("notes")
    data object Categories : Screen("categories")
    data object Profile : Screen("profile")
    data object DraftOrder : Screen("draft_order")

    data object ProductDetail : Screen("product_detail/{id}") {
        fun createRoute(id: Long) = "product_detail/$id"
    }

    data object ProductEdit : Screen("product_edit/{id}") {
        fun createRoute(id: Long? = null) = if (id != null) "product_edit/$id" else "product_edit"
    }

    data object NoteEdit : Screen("note_edit/{id}") {
        fun createRoute(id: Long? = null) = if (id != null) "note_edit/$id" else "note_edit"
    }

    data object Showcase : Screen("showcase")
}

@Composable
fun AppNavGraph(
    navController: NavHostController,
    container: AppContainer
) {
    val scope = rememberCoroutineScope()
    val context = LocalContext.current
    val snackbarHostState = remember { SnackbarHostState() }

    val homeViewModel: HomeViewModel = viewModel(factory = HomeViewModelFactory(container.productRepository))
    val categoryViewModel: CategoryViewModel = viewModel(factory = CategoryViewModelFactory(container.categoryRepository))
    val draftOrderViewModel: DraftOrderViewModel = viewModel(factory = DraftOrderViewModelFactory(container.orderNoteRepository))
    val orderNotesViewModel: OrderNotesViewModel = viewModel(factory = OrderNotesViewModelFactory(container.orderNoteRepository))
    val profileViewModel: ProfileViewModel = viewModel(factory = ProfileViewModelFactory(container.profileRepository))

    val categories by container.categoryRepository.getAllCategories().collectAsState(initial = emptyList())
    val allProducts by container.productRepository.getFilteredProducts().collectAsState(initial = emptyList())
    val profileState by profileViewModel.uiState.collectAsState()
    val businessProfile = (profileState as? UiState.Success)?.data
    val cartItemCount by draftOrderViewModel.totalItemCount.collectAsState()

    // Ensure no orphan image files remain across app launches
    LaunchedEffect(Unit) {
        container.productRepository.cleanupOrphans()
    }

    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route
    val showBottomBar = currentRoute in setOf(
        Screen.Catalogue.route,
        Screen.Notes.route,
        Screen.Categories.route,
        Screen.Profile.route
    )

    Scaffold(
        snackbarHost = { SnackbarHost(snackbarHostState) },
        bottomBar = {
            if (showBottomBar) {
                NavigationBar {
                    NavigationBarItem(
                        selected = currentRoute == Screen.Catalogue.route,
                        onClick = {
                            navController.navigate(Screen.Catalogue.route) {
                                popUpTo(navController.graph.findStartDestination().id) { saveState = true }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        icon = { Icon(Icons.Default.GridView, contentDescription = stringResource(R.string.tab_catalogue)) },
                        label = { Text(stringResource(R.string.tab_catalogue)) }
                    )
                    NavigationBarItem(
                        selected = currentRoute == Screen.Notes.route,
                        onClick = {
                            navController.navigate(Screen.Notes.route) {
                                popUpTo(navController.graph.findStartDestination().id) { saveState = true }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        icon = { Icon(Icons.Default.Description, contentDescription = stringResource(R.string.tab_notes)) },
                        label = { Text(stringResource(R.string.tab_notes)) }
                    )
                    NavigationBarItem(
                        selected = currentRoute == Screen.Categories.route,
                        onClick = {
                            navController.navigate(Screen.Categories.route) {
                                popUpTo(navController.graph.findStartDestination().id) { saveState = true }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        icon = { Icon(Icons.Default.Category, contentDescription = stringResource(R.string.tab_categories)) },
                        label = { Text(stringResource(R.string.tab_categories)) }
                    )
                    NavigationBarItem(
                        selected = currentRoute == Screen.Profile.route,
                        onClick = {
                            navController.navigate(Screen.Profile.route) {
                                popUpTo(navController.graph.findStartDestination().id) { saveState = true }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        icon = { Icon(Icons.Default.Store, contentDescription = stringResource(R.string.tab_profile)) },
                        label = { Text(stringResource(R.string.tab_profile)) }
                    )
                }
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = Screen.Catalogue.route,
            modifier = Modifier.padding(innerPadding)
        ) {
            composable(Screen.Catalogue.route) {
                CatalogueHomeScreen(
                    viewModel = homeViewModel,
                    businessProfile = businessProfile,
                    categories = categories,
                    onProductClick = { id -> navController.navigate(Screen.ProductDetail.createRoute(id)) },
                    onAddClick = { navController.navigate("product_edit") }
                )
            }

            composable(Screen.Notes.route) {
                OrderNotesScreen(
                    viewModel = orderNotesViewModel,
                    draftCount = cartItemCount,
                    onOpenDraftCart = { navController.navigate(Screen.DraftOrder.route) },
                    onNoteClick = { id -> navController.navigate("note_edit/$id") },
                    onAddNoteClick = { navController.navigate("note_edit") }
                )
            }

            composable(Screen.Categories.route) {
                CategoriesScreen(viewModel = categoryViewModel)
            }

            composable(Screen.Profile.route) {
                ProfileScreen(
                    viewModel = profileViewModel,
                    products = allProducts,
                    categories = categories,
                    onEnterShowcase = {
                        navController.navigate(Screen.Showcase.route) {
                            launchSingleTop = true
                        }
                    }
                )
            }

            composable(Screen.DraftOrder.route) {
                DraftOrderScreen(
                    draftOrderViewModel = draftOrderViewModel,
                    onBack = { navController.popBackStack() },
                    onSavedAsOrderNote = {
                        navController.navigate(Screen.Notes.route) {
                            popUpTo(Screen.Catalogue.route)
                            launchSingleTop = true
                        }
                    }
                )
            }

            composable(
                route = "product_detail/{id}",
                arguments = listOf(navArgument("id") { type = NavType.LongType })
            ) { backStackEntry ->
                val id = backStackEntry.arguments?.getLong("id") ?: 0L
                val productResult by remember(id) {
                    container.productRepository.getProductWithImagesFlow(id)
                        .map<com.creativelayers.catalogue.data.db.relation.ProductWithImages?, Pair<Boolean, com.creativelayers.catalogue.data.db.relation.ProductWithImages?>> {
                            false to it
                        }
                }.collectAsState(initial = true to null)

                ProductDetailScreen(
                    productWithImages = productResult.second,
                    businessProfile = businessProfile,
                    isLoading = productResult.first,
                    onBack = { navController.popBackStack() },
                    onEdit = { editId -> navController.navigate(Screen.ProductEdit.createRoute(editId)) },
                    onDelete = { target ->
                        scope.launch {
                            container.productRepository.deleteProduct(target)
                            draftOrderViewModel.removeItem(target.product.id)
                            navController.popBackStack()
                            snackbarHostState.showSnackbar(
                                context.getString(R.string.product_deleted_snackbar)
                            )
                        }
                    },
                    onAddToOrderNote = { target -> draftOrderViewModel.addProduct(target) }
                )
            }

            composable(
                route = "product_edit/{id}",
                arguments = listOf(navArgument("id") {
                    type = NavType.LongType
                    defaultValue = -1L
                })
            ) { backStackEntry ->
                val id = backStackEntry.arguments?.getLong("id") ?: -1L
                ProductEditScreen(
                    productId = if (id == -1L) null else id,
                    productRepository = container.productRepository,
                    categories = categories,
                    onAddCategory = { name -> categoryViewModel.addCategory(name) },
                    onSaved = { navController.popBackStack() },
                    onBack = { navController.popBackStack() }
                )
            }

            composable("product_edit") {
                ProductEditScreen(
                    productId = null,
                    productRepository = container.productRepository,
                    categories = categories,
                    onAddCategory = { name -> categoryViewModel.addCategory(name) },
                    onSaved = { navController.popBackStack() },
                    onBack = { navController.popBackStack() }
                )
            }

            composable(
                route = "note_edit/{id}",
                arguments = listOf(navArgument("id") {
                    type = NavType.LongType
                    defaultValue = -1L
                })
            ) { backStackEntry ->
                val id = backStackEntry.arguments?.getLong("id") ?: -1L
                val noteId = if (id == -1L) null else id
                val noteEditViewModel: NoteEditViewModel = viewModel(
                    factory = NoteEditViewModelFactory(container.orderNoteRepository, container.productRepository, noteId)
                )
                NoteEditScreen(
                    viewModel = noteEditViewModel,
                    onBack = { navController.popBackStack() },
                    onSaved = { navController.popBackStack() }
                )
            }

            composable("note_edit") {
                val noteEditViewModel: NoteEditViewModel = viewModel(
                    factory = NoteEditViewModelFactory(container.orderNoteRepository, container.productRepository, null)
                )
                NoteEditScreen(
                    viewModel = noteEditViewModel,
                    onBack = { navController.popBackStack() },
                    onSaved = { navController.popBackStack() }
                )
            }

            composable(Screen.Showcase.route) {
                ShowcaseScreen(
                    products = allProducts,
                    categories = categories,
                    businessProfile = businessProfile,
                    onExitConfirmed = {
                        navController.popBackStack(Screen.Catalogue.route, inclusive = false)
                    }
                )
            }
        }
    }
}
