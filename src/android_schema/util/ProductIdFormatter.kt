package com.creativelayers.catalogue.util

/**
 * Formats a permanent numeric product counter into a display Product ID:
 * - 1 -> "PD 001"
 * - 12 -> "PD 012"
 * - 105 -> "PD 105"
 * - 1000 -> "PD 1000"
 */
fun formatProductId(number: Int): String {
    val safeNumber = number.coerceAtLeast(1)
    return "PD " + safeNumber.toString().padStart(3, '0')
}
