package com.creativelayers.catalogue.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Clear
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.creativelayers.catalogue.data.db.entity.OrderNote
import com.creativelayers.catalogue.data.db.entity.OrderStatus
import com.creativelayers.catalogue.data.db.relation.OrderNoteWithItems
import com.creativelayers.catalogue.ui.viewmodel.OrderNotesViewModel
import com.creativelayers.catalogue.ui.viewmodel.UiState
import java.text.SimpleDateFormat
import java.util.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OrderNotesScreen(
    viewModel: OrderNotesViewModel,
    draftCount: Int = 0,
    onOpenDraftCart: () -> Unit = {},
    onNoteClick: (Long) -> Unit,
    onAddNoteClick: () -> Unit
) {
    val uiState by viewModel.uiState.collectAsState()
    val searchQuery by viewModel.searchQuery.collectAsState()
    val statusFilter by viewModel.statusFilter.collectAsState()

    var deletingNote by remember { mutableStateOf<OrderNote?>(null) }
    val dateFormatter = remember { SimpleDateFormat("dd MMM yyyy, hh:mm a", Locale.getDefault()) }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Order Notes") },
                actions = {
                    if (draftCount > 0) {
                        IconButton(onClick = onOpenDraftCart) {
                            BadgedBox(badge = { Badge { Text(draftCount.toString()) } }) {
                                Icon(Icons.Default.ShoppingCart, contentDescription = "Open draft order note")
                            }
                        }
                    }
                }
            )
        },
        floatingActionButton = {
            FloatingActionButton(onClick = onAddNoteClick) {
                Icon(Icons.Default.Add, contentDescription = "New order note")
            }
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .padding(padding)
                .fillMaxSize()
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = viewModel::setSearchQuery,
                placeholder = { Text("Search by customer name...") },
                leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
                trailingIcon = {
                    if (searchQuery.isNotEmpty()) {
                        IconButton(onClick = { viewModel.setSearchQuery("") }) {
                            Icon(Icons.Default.Clear, contentDescription = "Clear")
                        }
                    }
                },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp)
            )

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(
                    selected = statusFilter == null,
                    onClick = { viewModel.setStatusFilter(null) },
                    label = { Text("All") }
                )
                FilterChip(
                    selected = statusFilter == OrderStatus.PENDING,
                    onClick = { viewModel.setStatusFilter(OrderStatus.PENDING) },
                    label = { Text("Pending") }
                )
                FilterChip(
                    selected = statusFilter == OrderStatus.DONE,
                    onClick = { viewModel.setStatusFilter(OrderStatus.DONE) },
                    label = { Text("Done") }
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
                is UiState.Success -> {
                    if (state.data.isEmpty()) {
                        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                            Text("No order notes match your filter.")
                        }
                    } else {
                        LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            items(state.data, key = { it.orderNote.id }) { entry ->
                                val note = entry.orderNote
                                val itemSummary = if (entry.items.isEmpty()) {
                                    "No catalogue items attached"
                                } else {
                                    entry.items.joinToString(", ") { "${it.quantity}x ${it.productNameSnapshot}" }
                                }
                                val referenceTotal = entry.items.sumOf { it.priceSnapshot * it.quantity }

                                val dismissState = rememberSwipeToDismissBoxState(
                                    confirmValueChange = { value ->
                                        when (value) {
                                            SwipeToDismissBoxValue.StartToEnd -> {
                                                viewModel.toggleStatus(note)
                                                false
                                            }
                                            SwipeToDismissBoxValue.EndToStart -> {
                                                deletingNote = note
                                                false
                                            }
                                            else -> false
                                        }
                                    }
                                )

                                SwipeToDismissBox(
                                    state = dismissState,
                                    backgroundContent = {
                                        Surface(
                                            shape = RoundedCornerShape(16.dp),
                                            color = MaterialTheme.colorScheme.surfaceVariant,
                                            modifier = Modifier.fillMaxSize()
                                        ) {
                                            Row(
                                                modifier = Modifier
                                                    .fillMaxSize()
                                                    .padding(horizontal = 20.dp),
                                                horizontalArrangement = Arrangement.SpaceBetween,
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Text("Toggle Status", fontWeight = FontWeight.SemiBold)
                                                Text("Delete", color = MaterialTheme.colorScheme.error, fontWeight = FontWeight.SemiBold)
                                            }
                                        }
                                    }
                                ) {
                                    Card(
                                        shape = RoundedCornerShape(16.dp),
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clickable { onNoteClick(note.id) }
                                    ) {
                                        Column(
                                            modifier = Modifier.padding(16.dp),
                                            verticalArrangement = Arrangement.spacedBy(6.dp)
                                        ) {
                                            Row(
                                                modifier = Modifier.fillMaxWidth(),
                                                horizontalArrangement = Arrangement.SpaceBetween,
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Text(
                                                    note.customerName,
                                                    style = MaterialTheme.typography.titleMedium,
                                                    fontWeight = FontWeight.Bold
                                                )
                                                AssistChip(
                                                    onClick = { viewModel.toggleStatus(note) },
                                                    label = { Text(if (note.status == OrderStatus.DONE) "Done" else "Pending") },
                                                    leadingIcon = {
                                                        Icon(Icons.Default.CheckCircle, contentDescription = null, modifier = Modifier.size(16.dp))
                                                    }
                                                )
                                            }

                                            Text(itemSummary, style = MaterialTheme.typography.bodyMedium)

                                            if (note.note.isNotBlank()) {
                                                Text(note.note, style = MaterialTheme.typography.bodySmall)
                                            }

                                            Row(
                                                modifier = Modifier.fillMaxWidth(),
                                                horizontalArrangement = Arrangement.SpaceBetween,
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Text(
                                                    dateFormatter.format(Date(note.createdAt)),
                                                    style = MaterialTheme.typography.labelSmall
                                                )
                                                Row(verticalAlignment = Alignment.CenterVertically) {
                                                    Text(
                                                        "Ref total: ₹${referenceTotal.toLong()}",
                                                        style = MaterialTheme.typography.labelLarge,
                                                        fontWeight = FontWeight.Bold
                                                    )
                                                    IconButton(onClick = { deletingNote = note }) {
                                                        Icon(Icons.Default.Delete, contentDescription = "Delete note")
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    deletingNote?.let { target ->
        AlertDialog(
            onDismissRequest = { deletingNote = null },
            title = { Text("Delete Order Note?") },
            text = { Text("Delete order note for \"${target.customerName}\"? This action cannot be undone.") },
            confirmButton = {
                TextButton(onClick = {
                    viewModel.deleteOrderNote(target)
                    deletingNote = null
                }) {
                    Text("Delete", color = MaterialTheme.colorScheme.error)
                }
            },
            dismissButton = {
                TextButton(onClick = { deletingNote = null }) {
                    Text("Cancel")
                }
            }
        )
    }
}
