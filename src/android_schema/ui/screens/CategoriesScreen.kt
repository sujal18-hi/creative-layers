package com.creativelayers.catalogue.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ArrowDownward
import androidx.compose.material.icons.filled.ArrowUpward
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Folder
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.creativelayers.catalogue.data.db.dao.CategoryWithCount
import com.creativelayers.catalogue.ui.viewmodel.CategoryManagementState
import com.creativelayers.catalogue.ui.viewmodel.CategoryViewModel
import com.creativelayers.catalogue.ui.viewmodel.UiState

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CategoriesScreen(
    viewModel: CategoryViewModel
) {
    val uiState by viewModel.uiState.collectAsState()
    val validationError by viewModel.validationError.collectAsState()

    var newSectionName by remember { mutableStateOf("") }
    var renamingSection by remember { mutableStateOf<CategoryWithCount?>(null) }
    var renameText by remember { mutableStateOf("") }
    var deletingSection by remember { mutableStateOf<CategoryWithCount?>(null) }

    Scaffold(
        topBar = {
            TopAppBar(title = { Text("Sections & Categories") })
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .padding(padding)
                .fillMaxSize()
                .imePadding()
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // Add section input row
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedTextField(
                    value = newSectionName,
                    onValueChange = {
                        newSectionName = it
                        viewModel.clearError()
                    },
                    label = { Text("New section name") },
                    singleLine = true,
                    isError = validationError != null,
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(16.dp)
                )
                Button(
                    onClick = {
                        viewModel.addCategory(newSectionName) {
                            newSectionName = ""
                        }
                    },
                    modifier = Modifier.heightIn(min = 48.dp),
                    shape = RoundedCornerShape(16.dp)
                ) {
                    Icon(Icons.Default.Add, contentDescription = "Add section")
                    Spacer(Modifier.width(4.dp))
                    Text("Add")
                }
            }

            if (validationError != null) {
                Text(
                    text = validationError!!,
                    color = MaterialTheme.colorScheme.error,
                    style = MaterialTheme.typography.bodySmall
                )
            }

            when (val state = uiState) {
                is UiState.Loading -> {
                    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator()
                    }
                }
                is UiState.Error -> {
                    Text(state.message, color = MaterialTheme.colorScheme.error)
                }
                is UiState.Success<CategoryManagementState> -> {
                    val data = state.data
                    LazyColumn(
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                        modifier = Modifier.fillMaxSize()
                    ) {
                        itemsIndexed(data.sections, key = { _, item -> item.id }) { index, section ->
                            Card(
                                shape = RoundedCornerShape(16.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(Icons.Default.Folder, contentDescription = null, modifier = Modifier.size(24.dp))
                                    Spacer(Modifier.width(10.dp))
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            section.name,
                                            style = MaterialTheme.typography.titleMedium,
                                            fontWeight = androidx.compose.ui.text.font.FontWeight.SemiBold,
                                            maxLines = 1,
                                            overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis
                                        )
                                        Text(
                                            "${section.productCount} products",
                                            style = MaterialTheme.typography.bodySmall
                                        )
                                    }
                                    IconButton(
                                        onClick = { viewModel.reorderSections(index, index - 1, data.sections) },
                                        enabled = index > 0,
                                        modifier = Modifier.size(40.dp)
                                    ) {
                                        Icon(Icons.Default.ArrowUpward, contentDescription = "Move up", modifier = Modifier.size(18.dp))
                                    }
                                    IconButton(
                                        onClick = { viewModel.reorderSections(index, index + 1, data.sections) },
                                        enabled = index < data.sections.lastIndex,
                                        modifier = Modifier.size(40.dp)
                                    ) {
                                        Icon(Icons.Default.ArrowDownward, contentDescription = "Move down", modifier = Modifier.size(18.dp))
                                    }
                                    IconButton(
                                        onClick = {
                                            renamingSection = section
                                            renameText = section.name
                                            viewModel.clearError()
                                        },
                                        modifier = Modifier.size(40.dp)
                                    ) {
                                        Icon(Icons.Default.Edit, contentDescription = "Rename", modifier = Modifier.size(18.dp))
                                    }
                                    IconButton(
                                        onClick = { deletingSection = section },
                                        modifier = Modifier.size(40.dp)
                                    ) {
                                        Icon(Icons.Default.Delete, contentDescription = "Delete", modifier = Modifier.size(18.dp))
                                    }
                                }
                            }
                        }

                        // Uncategorized section card
                        item(key = "uncategorized") {
                            Card(
                                shape = RoundedCornerShape(16.dp),
                                colors = CardDefaults.cardColors(
                                    containerColor = MaterialTheme.colorScheme.surfaceVariant
                                ),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(14.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(Icons.Default.Folder, contentDescription = null)
                                    Spacer(Modifier.width(12.dp))
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("Uncategorized", style = MaterialTheme.typography.titleMedium)
                                        Text(
                                            "${data.uncategorizedCount} products (default fallback)",
                                            style = MaterialTheme.typography.bodySmall
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    // Rename dialog
    renamingSection?.let { section ->
        AlertDialog(
            onDismissRequest = { renamingSection = null },
            title = { Text("Rename Section") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = renameText,
                        onValueChange = {
                            renameText = it
                            viewModel.clearError()
                        },
                        singleLine = true,
                        isError = validationError != null,
                        label = { Text("Section name") }
                    )
                    if (validationError != null) {
                        Text(validationError!!, color = MaterialTheme.colorScheme.error)
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = {
                    viewModel.renameCategory(section, renameText) {
                        renamingSection = null
                    }
                }) { Text("Save") }
            },
            dismissButton = {
                TextButton(onClick = { renamingSection = null }) { Text("Cancel") }
            }
        )
    }

    // Delete confirmation dialog
    deletingSection?.let { section ->
        AlertDialog(
            onDismissRequest = { deletingSection = null },
            title = { Text("Delete \"${section.name}\"?") },
            text = {
                Text("Products in this section will not be deleted. They will become Uncategorized.")
            },
            confirmButton = {
                TextButton(onClick = {
                    viewModel.deleteCategory(section)
                    deletingSection = null
                }) { Text("Delete") }
            },
            dismissButton = {
                TextButton(onClick = { deletingSection = null }) { Text("Cancel") }
            }
        )
    }
}
