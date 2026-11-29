package com.creativelayers.catalogue.ui.screens

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.PictureAsPdf
import androidx.compose.material.icons.filled.Slideshow
import androidx.compose.material.icons.filled.Store
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.creativelayers.catalogue.data.db.entity.BusinessProfile
import com.creativelayers.catalogue.data.db.entity.Category
import com.creativelayers.catalogue.data.db.relation.ProductWithImages
import com.creativelayers.catalogue.ui.components.BackupRestoreSettingsCard
import com.creativelayers.catalogue.ui.components.PdfExportDialog
import com.creativelayers.catalogue.ui.viewmodel.ProfileViewModel
import com.creativelayers.catalogue.ui.viewmodel.UiState
import kotlinx.coroutines.launch
import java.io.File

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProfileScreen(
    viewModel: ProfileViewModel,
    products: List<ProductWithImages> = emptyList(),
    categories: List<Category> = emptyList(),
    onEnterShowcase: () -> Unit = {}
) {
    val uiState by viewModel.uiState.collectAsState()
    val validation by viewModel.validation.collectAsState()
    val context = LocalContext.current
    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    var showPdfExportDialog by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        viewModel.savedEvent.collect { msg ->
            snackbarHostState.showSnackbar(msg)
        }
    }

    var name by remember { mutableStateOf("Creative Layers") }
    var phone by remember { mutableStateOf("") }
    var address by remember { mutableStateOf("") }
    var logoPath by remember { mutableStateOf<String?>(null) }
    var hydrated by remember { mutableStateOf(false) }

    LaunchedEffect(uiState) {
        val success = uiState as? UiState.Success<BusinessProfile?>
        val profile = success?.data
        if (profile != null && !hydrated) {
            name = profile.name.ifBlank { "Creative Layers" }
            phone = profile.phone.orEmpty()
            address = profile.address.orEmpty()
            logoPath = profile.logoPath
            hydrated = true
        }
    }

    val logoPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri: Uri? ->
        uri?.let {
            context.contentResolver.openInputStream(it)?.use { stream ->
                viewModel.importLogo(stream) { savedPath ->
                    if (savedPath != null) {
                        logoPath = savedPath
                    }
                }
            }
        }
    }

    Scaffold(
        topBar = { TopAppBar(title = { Text("Business Profile") }) },
        snackbarHost = { SnackbarHost(snackbarHostState) }
    ) { padding ->
        Column(
            modifier = Modifier
                .padding(padding)
                .fillMaxSize()
                .imePadding()
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Circular Logo Preview & Picker
            Column(
                modifier = Modifier.fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(104.dp)
                        .clip(CircleShape)
                        .background(MaterialTheme.colorScheme.primaryContainer)
                        .clickable {
                            logoPickerLauncher.launch(
                                PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                            )
                        },
                    contentAlignment = Alignment.Center
                ) {
                    if (!logoPath.isNullOrBlank()) {
                        AsyncImage(
                            model = File(logoPath!!),
                            contentDescription = "Business Logo",
                            modifier = Modifier.fillMaxSize(),
                            contentScale = ContentScale.Crop
                        )
                    } else {
                        Icon(
                            Icons.Default.Store,
                            contentDescription = "Business Logo",
                            modifier = Modifier.size(44.dp),
                            tint = MaterialTheme.colorScheme.onPrimaryContainer
                        )
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(
                        onClick = {
                            logoPickerLauncher.launch(
                                PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                            )
                        }
                    ) {
                        Icon(Icons.Default.CameraAlt, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Pick Logo")
                    }
                    if (!logoPath.isNullOrBlank()) {
                        TextButton(onClick = { logoPath = null }) {
                            Text("Remove")
                        }
                    }
                }
            }

            OutlinedTextField(
                value = name,
                onValueChange = { name = it },
                label = { Text("Business Name *") },
                isError = validation.nameError != null,
                supportingText = validation.nameError?.let { { Text(it) } },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp)
            )

            OutlinedTextField(
                value = phone,
                onValueChange = { phone = it },
                label = { Text("Phone Number (India)") },
                placeholder = { Text("+91 98765 43210") },
                isError = validation.phoneError != null,
                supportingText = validation.phoneError?.let { { Text(it) } },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp)
            )

            OutlinedTextField(
                value = address,
                onValueChange = { address = it },
                label = { Text("Business Address") },
                minLines = 3,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp)
            )

            Button(
                onClick = {
                    viewModel.saveProfile(
                        name = name,
                        phone = phone,
                        address = address,
                        logoPath = logoPath
                    )
                },
                enabled = !validation.isSaving,
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 48.dp),
                shape = RoundedCornerShape(16.dp)
            ) {
                Text(if (validation.isSaving) "Saving..." else "Save Profile")
            }

            OutlinedButton(
                onClick = { showPdfExportDialog = true },
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 48.dp),
                shape = RoundedCornerShape(16.dp)
            ) {
                Icon(Icons.Default.PictureAsPdf, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("Generate PDF Catalogue")
            }

            OutlinedButton(
                onClick = onEnterShowcase,
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 48.dp),
                shape = RoundedCornerShape(16.dp)
            ) {
                Icon(Icons.Default.Slideshow, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("Customer Showcase Mode")
            }

            // Settings section: Backup & Restore ZIP
            BackupRestoreSettingsCard(
                onFeedbackMessage = { msg ->
                    scope.launch { snackbarHostState.showSnackbar(msg) }
                }
            )

            // About / How to use short card
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(Icons.Default.Info, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                        Text("About / How to use", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    }
                    Text(
                        "• Catalogue: Add your 3D printed models with multiple photos and ₹ prices.\n" +
                        "• Categories: Organize models into custom sections anytime.\n" +
                        "• Order Notes: Tap the cart icon on products to build customer order notes offline.\n" +
                        "• Branding: Your saved logo, name, phone, and address appear in the Home bar, PDF headers, and WhatsApp share footers.",
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            }
        }
    }

    PdfExportDialog(
        visible = showPdfExportDialog,
        products = products,
        categories = categories,
        businessProfile = (uiState as? UiState.Success)?.data,
        onDismiss = { showPdfExportDialog = false },
        onFeedbackMessage = { msg ->
            scope.launch { snackbarHostState.showSnackbar(msg) }
        }
    )
}
