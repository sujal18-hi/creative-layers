# Keep Room database, entities, DAOs, and generated implementations
-keep class * extends androidx.room.RoomDatabase
-keep @androidx.room.Entity class *
-keepclassmembers @androidx.room.Entity class * {
    *;
}
-keep @androidx.room.Dao interface *
-keep @androidx.room.Database class *
-keep class com.creativelayers.catalogue.data.db.** { *; }
-dontwarn androidx.room.paging.**

# Keep Kotlin metadata and coroutines internals
-keep class kotlin.Metadata { *; }
-keepnames class kotlinx.coroutines.internal.MainDispatcherFactory {}
-keepnames class kotlinx.coroutines.CoroutineExceptionHandler {}
-keepclassmembers class kotlinx.coroutines.** {
    volatile <fields>;
}

# Preserve SQLite / DataStore classes
-keepclassmembers class * extends android.database.sqlite.SQLiteOpenHelper {
    <init>(...);
}
