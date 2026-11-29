# Creative Layers Catalogue (`com.creativelayers.catalogue`)

Offline-only 3D printing product portfolio, order-note manager, PDF catalogue generator, WhatsApp product sharer, customer Showcase mode, and single-ZIP backup & restore application.

---

## Architecture Overview

This workspace includes:
- **`/src/android_schema/`** — Native Android (Kotlin, Jetpack Compose + Material 3, Room SQLite, KSP, Navigation Compose, DataStore, Coil) MVVM source, manifest, XML resources, adaptive icon, splash screen theme, and ProGuard/R8 rules.
- **`/src/`** — Interactive React + TypeScript + Tailwind CSS web preview running all flows locally with `localStorage` persistence.

### Android MVVM Layers
1. **Database (`/src/android_schema/data/db/`)**
   - `AppDatabase.kt`: Offline Room SQLite database (`creative_layers_catalogue.db`, WAL checkpoint & close helper for backup/restore). Zero network or Firebase dependencies.
   - **Entities**: `Product`, `ProductImage` (cascade delete), `Category` (nullable `SET_NULL` FK so deleting sections moves products to *Uncategorized*), `OrderNote`, `OrderNoteItem` (saved product name & price snapshots), and `BusinessProfile`.
   - **DAOs**: Reactive Kotlin `Flow` queries for filtered search, categories with product counts, order notes newest-first, and profile state.
2. **Private Media Storage (`/src/android_schema/data/storage/ImageStorage.kt`)**
   - Copies picked photos and the business logo into app-private `filesDir/images/` and `filesDir/logo/`, downscaling bitmaps (1600px max for products, 800px for logo) as JPEG 85%.
   - Cleans up removed files only after edits save and removes all image files on product deletion.
3. **Sharing, PDF & Backup (`/src/android_schema/...`)**
   - `WhatsAppShareHelper.kt` + `AndroidManifest.xml` + `res/xml/file_paths.xml`: `FileProvider` URIs with `ACTION_SEND` / `ACTION_SEND_MULTIPLE`, `ClipData`, and explicit `FLAG_GRANT_READ_URI_PERMISSION`, targeting `com.whatsapp` / `com.whatsapp.w4b` with system share sheet fallback.
   - `pdf/CatalogueGenerator.kt`: Offline A4 `PdfDocument` generator on `Dispatchers.IO` with cover page, 2 or 4 products/page, OOM-safe bitmap downscaling & recycling, wrapped captions, page numbers, footer, `FileProvider` share, and `MediaStore.Downloads` save.
   - `data/backup/BackupManager.kt`: Checkpoints Room WAL & closes DB, writes ZIP (`manifest.json`, DB file, `images/`, `logo/`) via SAF + `FileProvider` share, validates ZIP/manifest/SQLite header on restore, rewrites `ProductImage.filePath` and `BusinessProfile.logoPath` to live `filesDir`, and restarts app state.
4. **UI & Navigation (`/src/android_schema/navigation/` & `/src/android_schema/ui/`)**
   - `AppNavGraph.kt`: 4 bottom tabs (`Catalogue`, `Notes`, `Categories`, `Profile`) plus `product_detail/{id}`, `product_edit/{id?}`, `note_edit/{id?}`, `draft_order`, and `showcase`.
   - `ShowcaseScreen.kt`: Full-screen customer browse mode with `FLAG_KEEP_SCREEN_ON`, `BackHandler` blocking admin back navigation, search/section filter, swipeable images, and long-press logo + confirmation exit.
   - `res/values/strings.xml`, `res/values/themes.xml` (`Theme.CreativeLayers.Splash`), `res/mipmap-anydpi-v26/ic_launcher*.xml`, and `proguard-rules.pro`.

---

## Building the Android APK

Copy `/src/android_schema/` contents into your Android Studio module's `app/src/main/` (with `build.gradle.kts` and `proguard-rules.pro` in `app/`), then run:

```bash
./gradlew assembleDebug
```

For a minified release build with R8/ProGuard keeping Room entities & DAOs:

```bash
./gradlew assembleRelease
```

The debug APK will be generated at:
`app/build/outputs/apk/debug/app-debug.apk`

---

## Running the Web Preview

```bash
npm install
npm run lint
npm run build
npm run dev
```
