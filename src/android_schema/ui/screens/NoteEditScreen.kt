package com.creativelayers.catalogue.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.creativelayers.catalogue.data.db.entity.OrderStatus
import com.creativelayers.catalogue.ui.viewmodel.NoteEditViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NoteEditScreen(
    viewModel: NoteEditViewModel,
    onBack: () -> Unit,
    onSaved: () -> Unit
) {
    val formState by viewModel.formState.collectAsState()
    val availableProducts by viewModel.availableProducts.collectAsState()
    var showProductPicker by remember { mutableStateOf(false) }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(if (formState.noteId == null) "New Order Note" else "Edit Order Note") },
                navigationIcon = {
                    IconButton(onClick = onBack, modifier = Modifier.size(48.dp)) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back")
                    }
                }
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .padding(padding)
                .fillMaxSize()
                .imePadding()
                .navigationBarsPadding()
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            LazyColumn(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    OutlinedTextField(
                        value = formState.customerName,
                        onValueChange = viewModel::updateCustomerName,
                        label = { Text("Customer Name *") },
                        isError = formState.customerNameError != null,
                        supportingText = formState.customerNameError?.let { { Text(it) } },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(16.dp)
                    )
                }

                item {
                    OutlinedTextField(
                        value = formState.phone,
                        onValueChange = viewModel::updatePhone,
                        label = { Text("Phone (optional)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(16.dp)
                    )
                }

                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Status", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            FilterChip(
                                selected = formState.status == OrderStatus.PENDING,
                                onClick = { viewModel.updateStatus(OrderStatus.PENDING) },
                                label = { Text("Pending") }
                            )
                            FilterChip(
                                selected = formState.status == OrderStatus.DONE,
                                onClick = { viewModel.updateStatus(OrderStatus.DONE) },
                                label = { Text("Done") }
                            )
                        }
                    }
                }

                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            "Products (saved price snapshots)",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.SemiBold
                        )
                        FilledTonalButton(onClick = { showProductPicker = true }) {
                            Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Add Product")
                        }
                    }
                }

                itemsIndexed(formState.items) { index, item ->
                    Card(shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth()) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(item.productNameSnapshot, fontWeight = FontWeight.SemiBold)
                                Text(
                                    "Saved price: ₹${item.priceSnapshot.toLong()} • Subtotal: ₹${(item.priceSnapshot * item.quantity).toLong()}",
                                    style = MaterialTheme.typography.bodySmall
                                )
                            }
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                IconButton(onClick = { viewModel.updateItemQuantity(index, item.quantity - 1) }) {
                                    Icon(Icons.Default.Remove, contentDescription = "Decrease")
                                }
                                Text("${item.quantity}", fontWeight = FontWeight.Bold)
                                IconButton(onClick = { viewModel.updateItemQuantity(index, item.quantity + 1) }) {
                                    Icon(Icons.Default.Add, contentDescription = "Increase")
                                }
                                IconButton(onClick = { viewModel.removeItemAt(index) }) {
                                    Icon(Icons.Default.Delete, contentDescription = "Remove item")
                                }
                            }
                        }
                    }
                }

                item {
                    OutlinedTextField(
                        value = formState.note,
                        onValueChange = viewModel::updateNoteText,
                        label = { Text("Free-text Note (size, colour, deadline...)") },
                        minLines = 3,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(16.dp)
                    )
                }
            }

            HorizontalDivider()

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Reference Total (saved prices)", style = MaterialTheme.typography.bodyMedium)
                Text(
                    "₹${formState.referenceTotal.toLong()}",
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold
                )
            }

            Button(
                onClick = { viewModel.saveOrderNote(onSaved) },
                enabled = !formState.isSaving,
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 48.dp),
                shape = RoundedCornerShape(16.dp)
            ) {
                Text(if (formState.isSaving) "Saving..." else "Save Order Note")
            }
        }
    }

    if (showProductPicker) {
        ModalBottomSheet(onDismissRequest = { showProductPicker = false }) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text("Pick Product to Add", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                LazyColumn(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(availableProducts, key = { it.product.id }) { p ->
                        ListItem(
                            headlineContent = { Text(p.product.name) },
                            supportingContent = { Text("₹${p.product.price.toLong()}") },
                            modifier = Modifier.clickable {
                                viewModel.addProductFromPicker(p)
                                showProductPicker = false
                            }
                        )
                    }
                }
            }
        }
    }
}
