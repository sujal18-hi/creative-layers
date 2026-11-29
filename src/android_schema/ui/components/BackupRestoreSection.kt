package com.creativelayers.catalogue.ui.components

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Backup
import androidx.compose.material.icons.filled.Restore
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.creativelayers.catalogue.data.backup.BackupCreationResult
import com.creativelayers.catalogue.data.backup.BackupInspectionResult
import com.creativelayers.catalogue.data.backup.BackupManager
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun BackupRestoreSettingsCard(
    onFeedbackMessage: (String) -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var isBusy by remember { mutableStateOf(false) }
    var lastBackup by remember { mutableStateOf<BackupCreationResult?>(null) }
    var pendingRestore by remember { mutableStateOf<BackupInspectionResult?>(null) }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    // SAF launcher: user picks destination for backup ZIP
    val createBackupLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("application/zip")
    ) { destUri: Uri? ->
        if (destUri == null) return@rememberLauncherForActivityResult
        isBusy = true
        errorMessage = null
        scope.launch {
            val result = BackupManager.createBackupZip(context, safDestinationUri = destUri)
            isBusy = false
            result.onSuccess { created ->
                lastBackup = created
                onFeedbackMessage(
                    "Backup saved (${created.manifest.productsCount} products, ${created.manifest.imagesCount} images)"
                )
            }.onFailure { err ->
                errorMessage = err.localizedMessage ?: "Failed to create backup archive."
            }
        }
    }

    // SAF launcher: user picks ZIP to restore
    val openBackupLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { sourceUri: Uri? ->
        if (sourceUri == null) return@rememberLauncherForActivityResult
        isBusy = true
        errorMessage = null
        scope.launch {
            val inspection = BackupManager.inspectBackupZip(context, sourceUri)
            isBusy = false
            inspection.onSuccess { inspected ->
                pendingRestore = inspected
            }.onFailure { err ->
                errorMessage = err.localizedMessage ?: "Invalid or corrupt backup ZIP."
            }
        }
    }

    Card(
        shape = RoundedCornerShape(16.dp),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Icon(Icons.Default.Settings, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                Column {
                    Text(
                        text = "Settings • Backup & Restore",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "Export or restore a single ZIP with Room DB, product images, logo, and manifest.json.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }

            if (isBusy) {
                LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
            }

            errorMessage?.let { msg ->
                Surface(
                    color = MaterialTheme.colorScheme.errorContainer,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = msg,
                        color = MaterialTheme.colorScheme.onErrorContainer,
                        style = MaterialTheme.typography.bodySmall,
                        modifier = Modifier.padding(12.dp)
                    )
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Button(
                    enabled = !isBusy,
                    onClick = {
                        val stamp = SimpleDateFormat("yyyyMMdd_HHmm", Locale.US).format(Date())
                        createBackupLauncher.launch("CreativeLayers_Backup_$stamp.zip")
                    },
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Icon(Icons.Default.Backup, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Backup ZIP")
                }

                OutlinedButton(
                    enabled = !isBusy,
                    onClick = {
                        openBackupLauncher.launch(
                            arrayOf("application/zip", "application/x-zip-compressed", "application/octet-stream")
                        )
                    },
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Icon(Icons.Default.Restore, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Restore ZIP")
                }
            }

            lastBackup?.let { created ->
                OutlinedButton(
                    enabled = !isBusy,
                    onClick = {
                        val shared = BackupManager.shareBackupZip(context, created.contentUri)
                        if (!shared) onFeedbackMessage("No app available to share ZIP.")
                    },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Icon(Icons.Default.Share, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text("Share Last Backup ZIP")
                }
            }
        }
    }

    // Confirmation dialog before overwriting current database and files
    pendingRestore?.let { inspection ->
        val m = inspection.manifest
        AlertDialog(
            onDismissRequest = {
                if (!isBusy) {
                    inspection.stagingDir.deleteRecursively()
                    pendingRestore = null
                }
            },
            icon = { Icon(Icons.Default.Warning, contentDescription = null, tint = MaterialTheme.colorScheme.error) },
            title = { Text("Restore Backup?") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = "Restoring will permanently replace all current catalogue products, images, categories, order notes, and business profile.",
                        style = MaterialTheme.typography.bodyMedium
                    )
                    Text(
                        text = "Backup details:\n" +
                            "• Date: ${m.createdAtIso}\n" +
                            "• App Version: ${m.appVersion}\n" +
                            "• Products: ${m.productsCount} | Images: ${m.imagesCount}\n" +
                            "• Categories: ${m.categoriesCount} | Notes: ${m.orderNotesCount}",
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            },
            confirmButton = {
                Button(
                    colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.error),
                    onClick = {
                        isBusy = true
                        scope.launch {
                            val restoreResult = BackupManager.applyRestore(context, inspection)
                            isBusy = false
                            pendingRestore = null
                            restoreResult.onSuccess {
                                BackupManager.restartAppState(context)
                            }.onFailure { err ->
                                errorMessage = err.localizedMessage ?: "Restore failed."
                            }
                        }
                    }
                ) {
                    Text("Replace & Restart")
                }
            },
            dismissButton = {
                TextButton(onClick = {
                    inspection.stagingDir.deleteRecursively()
                    pendingRestore = null
                }) {
                    Text("Cancel")
                }
            }
        )
    }
}
