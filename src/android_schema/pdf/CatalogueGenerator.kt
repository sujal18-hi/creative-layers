package com.creativelayers.catalogue.pdf

import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.ClipData
import android.content.pm.PackageManager
import android.graphics.*
import android.graphics.pdf.PdfDocument
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import androidx.core.content.FileProvider
import com.creativelayers.catalogue.data.db.entity.BusinessProfile
import com.creativelayers.catalogue.data.db.relation.ProductWithImages
import com.creativelayers.catalogue.util.formatProductId
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.ceil
import kotlin.math.min

enum class PdfProductsPerPage(val count: Int, val label: String) {
    TWO(2, "2 Products / Page"),
    FOUR(4, "4 Products / Page")
}

data class PdfGenerationProgress(
    val currentStep: Int,
    val totalSteps: Int,
    val statusText: String
)

data class GeneratedPdfResult(
    val file: File,
    val contentUri: Uri,
    val pageCount: Int,
    val productCount: Int
)

object CatalogueGenerator {

    // Standard A4 size at 72 DPI (595 x 842 pt)
    private const val PAGE_WIDTH = 595
    private const val PAGE_HEIGHT = 842
    private const val MARGIN = 36f
    private const val FOOTER_HEIGHT = 36f

    private const val COLOR_PRIMARY = 0xFF1E6FEB.toInt()
    private const val COLOR_INK = 0xFF0F172A.toInt()
    private const val COLOR_MUTED = 0xFF475569.toInt()
    private const val COLOR_LIGHT_MUTED = 0xFF94A3B8.toInt()
    private const val COLOR_BORDER = 0xFFE2E8F0.toInt()
    private const val COLOR_CARD_BG = 0xFFF8FAFC.toInt()

    /**
     * Generates an A4 multi-page PDF catalogue on Dispatchers.IO using Android's PdfDocument.
     * Downscales every image prior to drawing and recycles bitmaps immediately to prevent OOM.
     */
    suspend fun generate(
        context: Context,
        businessProfile: BusinessProfile?,
        products: List<ProductWithImages>,
        productsPerPage: PdfProductsPerPage = PdfProductsPerPage.FOUR,
        selectedSectionLabel: String = "All Products",
        onProgress: (PdfGenerationProgress) -> Unit = {}
    ): Result<GeneratedPdfResult> = withContext(Dispatchers.IO) {
        val document = PdfDocument()
        try {
            val perPage = productsPerPage.count
            val chunks = if (products.isEmpty()) emptyList() else products.chunked(perPage)
            val totalPages = 1 + chunks.size
            val totalSteps = totalPages + 1 // +1 for writing to disk

            onProgress(PdfGenerationProgress(1, totalSteps, "Drawing cover page..."))

            // 1. Cover Page (Page 1)
            val coverInfo = PdfDocument.PageInfo.Builder(PAGE_WIDTH, PAGE_HEIGHT, 1).create()
            val coverPage = document.startPage(coverInfo)
            drawCoverPage(
                canvas = coverPage.canvas,
                profile = businessProfile,
                productCount = products.size,
                sectionLabel = selectedSectionLabel
            )
            document.finishPage(coverPage)

            // 2. Product Pages (Pages 2..N)
            chunks.forEachIndexed { pageIdx, pageProducts ->
                val pageNumber = pageIdx + 2
                onProgress(
                    PdfGenerationProgress(
                        currentStep = pageNumber,
                        totalSteps = totalSteps,
                        statusText = "Rendering page $pageNumber of $totalPages..."
                    )
                )

                val pageInfo = PdfDocument.PageInfo.Builder(PAGE_WIDTH, PAGE_HEIGHT, pageNumber).create()
                val page = document.startPage(pageInfo)
                drawProductPage(
                    canvas = page.canvas,
                    pageProducts = pageProducts,
                    productsPerPage = productsPerPage,
                    profile = businessProfile,
                    pageNumber = pageNumber,
                    totalPages = totalPages
                )
                document.finishPage(page)
            }

            // 3. Save to filesDir/pdfs/
            onProgress(PdfGenerationProgress(totalSteps, totalSteps, "Saving PDF to app storage..."))
            val pdfDir = File(context.filesDir, "pdfs").apply { if (!exists()) mkdirs() }
            val timestamp = SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(Date())
            val brandSlug = (businessProfile?.name?.takeIf { it.isNotBlank() } ?: "Creative_Layers")
                .replace(Regex("[^A-Za-z0-9]+"), "_")
                .trim('_')
            val outputFile = File(pdfDir, "${brandSlug}_Catalogue_$timestamp.pdf")

            FileOutputStream(outputFile).use { fos ->
                document.writeTo(fos)
                fos.flush()
            }

            val contentUri = FileProvider.getUriForFile(
                context,
                "${context.packageName}.fileprovider",
                outputFile
            )

            Result.success(
                GeneratedPdfResult(
                    file = outputFile,
                    contentUri = contentUri,
                    pageCount = totalPages,
                    productCount = products.size
                )
            )
        } catch (e: Exception) {
            Result.failure(e)
        } finally {
            document.close()
        }
    }

    private fun drawCoverPage(
        canvas: Canvas,
        profile: BusinessProfile?,
        productCount: Int,
        sectionLabel: String
    ) {
        val brandName = profile?.name?.takeIf { it.isNotBlank() } ?: "Creative Layers"
        val phone = profile?.phone?.takeIf { it.isNotBlank() }
        val address = profile?.address?.takeIf { it.isNotBlank() }

        // Background & Top accent banner
        canvas.drawColor(Color.WHITE)
        val accentPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = COLOR_PRIMARY }
        canvas.drawRect(0f, 0f, PAGE_WIDTH.toFloat(), 14f, accentPaint)

        // Subtle header card
        val cardPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = COLOR_CARD_BG }
        val cardRect = RectF(MARGIN, 64f, PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 90f)
        canvas.drawRoundRect(cardRect, 20f, 20f, cardPaint)

        val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = 1.5f
            color = COLOR_BORDER
        }
        canvas.drawRoundRect(cardRect, 20f, 20f, borderPaint)

        var cursorY = 140f

        // Circular Logo (downscaled safely)
        val logoSize = 112f
        val logoLeft = (PAGE_WIDTH - logoSize) / 2f
        val logoBitmap = profile?.logoPath?.let { decodeDownscaledBitmap(it, 320, 320) }
        if (logoBitmap != null) {
            try {
                drawCircularBitmap(canvas, logoBitmap, logoLeft, cursorY, logoSize)
            } finally {
                logoBitmap.recycle()
            }
        } else {
            canvas.drawCircle(
                PAGE_WIDTH / 2f,
                cursorY + logoSize / 2f,
                logoSize / 2f,
                accentPaint
            )
            val initialsPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.WHITE
                textSize = 36f
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                textAlign = Paint.Align.CENTER
            }
            val initials = brandName.split(Regex("\\s+")).take(2)
                .mapNotNull { it.firstOrNull()?.uppercaseChar() }.joinToString("")
                .ifEmpty { "CL" }
            canvas.drawText(initials, PAGE_WIDTH / 2f, cursorY + logoSize / 2f + 13f, initialsPaint)
        }
        cursorY += logoSize + 34f

        // Business Name ("Creative Layers")
        val titlePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = COLOR_INK
            textSize = 32f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        cursorY += drawWrappedCenteredText(
            canvas = canvas,
            text = brandName,
            paint = titlePaint,
            maxWidth = (PAGE_WIDTH - MARGIN * 4).toInt(),
            topY = cursorY
        ) + 12f

        val subtitlePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = COLOR_PRIMARY
            textSize = 16f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
        }
        canvas.drawText("3D Printing Product Catalogue", PAGE_WIDTH / 2f, cursorY + 14f, subtitlePaint)
        cursorY += 42f

        // Divider
        val dividerPaint = Paint().apply {
            color = COLOR_BORDER
            strokeWidth = 1.5f
        }
        canvas.drawLine(MARGIN * 2.5f, cursorY, PAGE_WIDTH - MARGIN * 2.5f, cursorY, dividerPaint)
        cursorY += 34f

        // Summary metadata pill text
        val metaPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = COLOR_MUTED
            textSize = 13f
            textAlign = Paint.Align.CENTER
        }
        val dateText = SimpleDateFormat("dd MMM yyyy", Locale.getDefault()).format(Date())
        canvas.drawText("Scope: $sectionLabel  •  $productCount Product(s)", PAGE_WIDTH / 2f, cursorY, metaPaint)
        cursorY += 22f
        canvas.drawText("Generated on $dateText", PAGE_WIDTH / 2f, cursorY, metaPaint)
        cursorY += 56f

        // Contact block (Phone & Address)
        val contactPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = COLOR_INK
            textSize = 13.5f
        }
        if (phone != null) {
            cursorY += drawWrappedCenteredText(
                canvas = canvas,
                text = "Phone: $phone",
                paint = contactPaint,
                maxWidth = (PAGE_WIDTH - MARGIN * 4).toInt(),
                topY = cursorY
            ) + 12f
        }
        if (address != null) {
            val addrPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = COLOR_MUTED
                textSize = 12.5f
            }
            drawWrappedCenteredText(
                canvas = canvas,
                text = address,
                paint = addrPaint,
                maxWidth = (PAGE_WIDTH - MARGIN * 4).toInt(),
                topY = cursorY
            )
        }

        // Cover bottom bar
        val bottomNotePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = COLOR_LIGHT_MUTED
            textSize = 10f
            textAlign = Paint.Align.CENTER
        }
        canvas.drawText(
            "$brandName • Offline Product Catalogue",
            PAGE_WIDTH / 2f,
            PAGE_HEIGHT - 44f,
            bottomNotePaint
        )
    }

    private fun drawProductPage(
        canvas: Canvas,
        pageProducts: List<ProductWithImages>,
        productsPerPage: PdfProductsPerPage,
        profile: BusinessProfile?,
        pageNumber: Int,
        totalPages: Int
    ) {
        canvas.drawColor(Color.WHITE)
        val brandName = profile?.name?.takeIf { it.isNotBlank() } ?: "Creative Layers"

        // Top mini header
        val headerBrandPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = COLOR_PRIMARY
            textSize = 11f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        canvas.drawText(brandName, MARGIN, 30f, headerBrandPaint)

        val headerLinePaint = Paint().apply {
            color = COLOR_BORDER
            strokeWidth = 1f
        }
        canvas.drawLine(MARGIN, 38f, PAGE_WIDTH - MARGIN, 38f, headerLinePaint)

        val contentTop = 52f
        val contentBottom = PAGE_HEIGHT - FOOTER_HEIGHT - 16f
        val availableHeight = contentBottom - contentTop
        val availableWidth = PAGE_WIDTH - (MARGIN * 2)

        if (productsPerPage == PdfProductsPerPage.TWO) {
            val gap = 18f
            val cardHeight = (availableHeight - gap) / 2f
            pageProducts.forEachIndexed { idx, item ->
                val top = contentTop + idx * (cardHeight + gap)
                val rect = RectF(MARGIN, top, MARGIN + availableWidth, top + cardHeight)
                drawHorizontalProductCard(canvas, item, rect)
            }
        } else {
            val colGap = 16f
            val rowGap = 16f
            val cardWidth = (availableWidth - colGap) / 2f
            val cardHeight = (availableHeight - rowGap) / 2f
            pageProducts.forEachIndexed { idx, item ->
                val row = idx / 2
                val col = idx % 2
                val left = MARGIN + col * (cardWidth + colGap)
                val top = contentTop + row * (cardHeight + rowGap)
                val rect = RectF(left, top, left + cardWidth, top + cardHeight)
                drawGridProductCard(canvas, item, rect)
            }
        }

        // Footer with business phone + page numbers
        val footerTop = PAGE_HEIGHT - FOOTER_HEIGHT
        canvas.drawLine(MARGIN, footerTop, PAGE_WIDTH - MARGIN, footerTop, headerLinePaint)

        val footerLeftPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = COLOR_MUTED
            textSize = 9.5f
        }
        val footerLeftText = listOfNotNull(
            brandName,
            profile?.phone?.takeIf { it.isNotBlank() }
        ).joinToString("  •  ")
        canvas.drawText(footerLeftText, MARGIN, footerTop + 20f, footerLeftPaint)

        val footerRightPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = COLOR_INK
            textSize = 9.5f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            textAlign = Paint.Align.RIGHT
        }
        canvas.drawText("Page $pageNumber of $totalPages", PAGE_WIDTH - MARGIN, footerTop + 20f, footerRightPaint)
    }

    /**
     * 2 products per page: wide horizontal card with large left image & right text column.
     */
    private fun drawHorizontalProductCard(canvas: Canvas, item: ProductWithImages, rect: RectF) {
        drawCardFrame(canvas, rect)
        val pad = 14f
        val imgSize = min(rect.height() - pad * 2, 200f)
        val imgRect = RectF(rect.left + pad, rect.top + pad, rect.left + pad + imgSize, rect.bottom - pad)
        drawProductCoverImage(canvas, item, imgRect, 480)

        val textLeft = imgRect.right + 16f
        val textWidth = (rect.right - pad - textLeft).toInt().coerceAtLeast(80)
        var textY = rect.top + pad

        // Section chip label
        val sectionPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = COLOR_MUTED
            textSize = 9.5f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        canvas.drawText((item.category?.name ?: "Uncategorized").uppercase(Locale.getDefault()), textLeft, textY + 10f, sectionPaint)
        textY += 20f

        // Product Name (wrapped)
        val namePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = COLOR_INK
            textSize = 15.5f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        textY += drawStaticLayoutText(canvas, item.product.name, namePaint, textLeft, textY, textWidth, maxLines = 2) + 4f

        // Permanent Product ID label under name
        if (item.product.productNumber > 0) {
            val idPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = COLOR_MUTED
                textSize = 9.5f
                typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
            }
            canvas.drawText(formatProductId(item.product.productNumber), textLeft, textY + 9f, idPaint)
            textY += 16f
        } else {
            textY += 4f
        }

        // Price in ₹
        val pricePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = COLOR_PRIMARY
            textSize = 17f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        canvas.drawText(formatIndianRupees(item.product.price), textLeft, textY + 14f, pricePaint)
        textY += 28f

        // Wrapped Caption
        val caption = item.product.caption.trim()
        if (caption.isNotEmpty()) {
            val captionPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = COLOR_MUTED
                textSize = 11f
            }
            val remainingHeight = (rect.bottom - pad - textY).coerceAtLeast(24f)
            val maxCaptionLines = (remainingHeight / 15f).toInt().coerceAtLeast(2)
            drawStaticLayoutText(canvas, caption, captionPaint, textLeft, textY, textWidth, maxLines = maxCaptionLines)
        }
    }

    /**
     * 4 products per page: clean 2x2 grid card with top image & bottom text.
     */
    private fun drawGridProductCard(canvas: Canvas, item: ProductWithImages, rect: RectF) {
        drawCardFrame(canvas, rect)
        val pad = 10f
        val imgHeight = rect.height() * 0.50f
        val imgRect = RectF(rect.left + pad, rect.top + pad, rect.right - pad, rect.top + pad + imgHeight)
        drawProductCoverImage(canvas, item, imgRect, 400)

        val textLeft = rect.left + pad
        val textWidth = (rect.width() - pad * 2).toInt().coerceAtLeast(60)
        var textY = imgRect.bottom + 10f

        val namePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = COLOR_INK
            textSize = 12.5f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        textY += drawStaticLayoutText(canvas, item.product.name, namePaint, textLeft, textY, textWidth, maxLines = 2) + 3f

        if (item.product.productNumber > 0) {
            val idPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = COLOR_MUTED
                textSize = 8.5f
                typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
            }
            canvas.drawText(formatProductId(item.product.productNumber), textLeft, textY + 8f, idPaint)
            textY += 13f
        } else {
            textY += 2f
        }

        val pricePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = COLOR_PRIMARY
            textSize = 13.5f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        canvas.drawText(formatIndianRupees(item.product.price), textLeft, textY + 12f, pricePaint)
        textY += 20f

        val caption = item.product.caption.trim()
        if (caption.isNotEmpty()) {
            val captionPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = COLOR_MUTED
                textSize = 9.8f
            }
            val remainingHeight = (rect.bottom - pad - textY).coerceAtLeast(16f)
            val maxCaptionLines = (remainingHeight / 13f).toInt().coerceAtLeast(1)
            drawStaticLayoutText(canvas, caption, captionPaint, textLeft, textY, textWidth, maxLines = maxCaptionLines)
        }
    }

    private fun drawCardFrame(canvas: Canvas, rect: RectF) {
        val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = COLOR_CARD_BG }
        val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeWidth = 1f
            color = COLOR_BORDER
        }
        canvas.drawRoundRect(rect, 12f, 12f, bgPaint)
        canvas.drawRoundRect(rect, 12f, 12f, strokePaint)
    }

    private fun drawProductCoverImage(
        canvas: Canvas,
        item: ProductWithImages,
        destRect: RectF,
        maxDecodeDim: Int
    ) {
        val coverPath = item.images.minByOrNull { it.position }?.filePath
        val placeholderBg = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFFE2E8F0.toInt() }
        canvas.drawRoundRect(destRect, 8f, 8f, placeholderBg)

        if (coverPath.isNullOrBlank()) return
        val bitmap = decodeDownscaledBitmap(coverPath, maxDecodeDim, maxDecodeDim) ?: return
        try {
            val saveCount = canvas.save()
            val clipPath = Path().apply { addRoundRect(destRect, 8f, 8f, Path.Direction.CW) }
            canvas.clipPath(clipPath)

            // Center-crop scaling into destRect
            val scale = maxOf(destRect.width() / bitmap.width, destRect.height() / bitmap.height)
            val drawnW = bitmap.width * scale
            val drawnH = bitmap.height * scale
            val left = destRect.left + (destRect.width() - drawnW) / 2f
            val top = destRect.top + (destRect.height() - drawnH) / 2f
            val drawRect = RectF(left, top, left + drawnW, top + drawnH)

            canvas.drawBitmap(bitmap, null, drawRect, Paint(Paint.FILTER_BITMAP_FLAG))
            canvas.restoreToCount(saveCount)
        } finally {
            bitmap.recycle()
        }
    }

    private fun drawCircularBitmap(
        canvas: Canvas,
        bitmap: Bitmap,
        left: Float,
        top: Float,
        size: Float
    ) {
        val saveCount = canvas.save()
        val rect = RectF(left, top, left + size, top + size)
        val path = Path().apply { addOval(rect, Path.Direction.CW) }
        canvas.clipPath(path)

        val scale = maxOf(size / bitmap.width, size / bitmap.height)
        val drawnW = bitmap.width * scale
        val drawnH = bitmap.height * scale
        val drawRect = RectF(
            left + (size - drawnW) / 2f,
            top + (size - drawnH) / 2f,
            left + (size - drawnW) / 2f + drawnW,
            top + (size - drawnH) / 2f + drawnH
        )
        canvas.drawBitmap(bitmap, null, drawRect, Paint(Paint.FILTER_BITMAP_FLAG))
        canvas.restoreToCount(saveCount)
    }

    /**
     * Two-pass downsampling decode to avoid OutOfMemoryError on large camera photos.
     */
    private fun decodeDownscaledBitmap(filePath: String, reqWidth: Int, reqHeight: Int): Bitmap? {
        val file = File(filePath)
        if (!file.exists() || !file.isFile) return null

        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(filePath, bounds)
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null

        var inSampleSize = 1
        val halfW = bounds.outWidth / 2
        val halfH = bounds.outHeight / 2
        while ((halfH / inSampleSize) >= reqHeight && (halfW / inSampleSize) >= reqWidth) {
            inSampleSize *= 2
        }

        val decodeOpts = BitmapFactory.Options().apply {
            this.inSampleSize = inSampleSize
            this.inPreferredConfig = Bitmap.Config.RGB_565
        }
        return BitmapFactory.decodeFile(filePath, decodeOpts)
    }

    private fun drawStaticLayoutText(
        canvas: Canvas,
        text: String,
        paint: TextPaint,
        left: Float,
        top: Float,
        width: Int,
        maxLines: Int
    ): Float {
        val layout = StaticLayout.Builder
            .obtain(text, 0, text.length, paint, width)
            .setAlignment(Layout.Alignment.ALIGN_NORMAL)
            .setLineSpacing(0f, 1.15f)
            .setMaxLines(maxLines)
            .setEllipsize(android.text.TextUtils.TruncateAt.END)
            .build()

        canvas.save()
        canvas.translate(left, top)
        layout.draw(canvas)
        canvas.restore()
        return layout.height.toFloat()
    }

    private fun drawWrappedCenteredText(
        canvas: Canvas,
        text: String,
        paint: TextPaint,
        maxWidth: Int,
        topY: Float
    ): Float {
        val layout = StaticLayout.Builder
            .obtain(text, 0, text.length, paint, maxWidth)
            .setAlignment(Layout.Alignment.ALIGN_CENTER)
            .setLineSpacing(0f, 1.15f)
            .build()

        val left = (PAGE_WIDTH - maxWidth) / 2f
        canvas.save()
        canvas.translate(left, topY)
        layout.draw(canvas)
        canvas.restore()
        return layout.height.toFloat()
    }

    private fun formatIndianRupees(price: Double): String {
        val formatter = NumberFormat.getCurrencyInstance(Locale("en", "IN"))
        formatter.maximumFractionDigits = 0
        return formatter.format(price)
    }

    /**
     * Shares the generated PDF via FileProvider with proper URI read permissions.
     */
    fun sharePdf(context: Context, result: GeneratedPdfResult): Boolean {
        val shareIntent = Intent(Intent.ACTION_SEND).apply {
            type = "application/pdf"
            putExtra(Intent.EXTRA_STREAM, result.contentUri)
            putExtra(Intent.EXTRA_SUBJECT, result.file.nameWithoutExtension)
            clipData = ClipData.newRawUri("Catalogue PDF", result.contentUri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }

        val resInfos = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            context.packageManager.queryIntentActivities(
                shareIntent,
                PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_DEFAULT_ONLY.toLong())
            )
        } else {
            @Suppress("DEPRECATION")
            context.packageManager.queryIntentActivities(shareIntent, PackageManager.MATCH_DEFAULT_ONLY)
        }
        for (info in resInfos) {
            context.grantUriPermission(
                info.activityInfo.packageName,
                result.contentUri,
                Intent.FLAG_GRANT_READ_URI_PERMISSION
            )
        }

        return try {
            context.startActivity(Intent.createChooser(shareIntent, "Share PDF Catalogue"))
            true
        } catch (_: Exception) {
            false
        }
    }

    /**
     * Copies the generated PDF into public Downloads using MediaStore (API 29+)
     * or public Downloads directory fallback on API 24-28.
     */
    suspend fun saveToDownloads(context: Context, sourceFile: File): Result<String> = withContext(Dispatchers.IO) {
        try {
            if (!sourceFile.exists()) {
                return@withContext Result.failure(IllegalStateException("Source PDF not found"))
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, sourceFile.name)
                    put(MediaStore.Downloads.MIME_TYPE, "application/pdf")
                    put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/CreativeLayers")
                    put(MediaStore.Downloads.IS_PENDING, 1)
                }

                val resolver = context.contentResolver
                val itemUri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    ?: return@withContext Result.failure(IllegalStateException("Failed to create MediaStore entry"))

                resolver.openOutputStream(itemUri)?.use { out ->
                    FileInputStream(sourceFile).use { input ->
                        input.copyTo(out)
                    }
                }

                values.clear()
                values.put(MediaStore.Downloads.IS_PENDING, 0)
                resolver.update(itemUri, values, null, null)

                Result.success("Saved to Downloads/CreativeLayers/${sourceFile.name}")
            } else {
                @Suppress("DEPRECATION")
                val downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                if (!downloadsDir.exists()) downloadsDir.mkdirs()
                val destFile = File(downloadsDir, sourceFile.name)
                FileInputStream(sourceFile).use { input ->
                    FileOutputStream(destFile).use { out ->
                        input.copyTo(out)
                    }
                }
                Result.success("Saved to Downloads/${sourceFile.name}")
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
}
