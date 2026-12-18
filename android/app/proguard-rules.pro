# ==============================================================================
# ChibiMate R8 / ProGuard Optimization & Obfuscation Rules
# ==============================================================================

# Preserve source line numbers and attributes for Play Console crash deobfuscation & reflection
-renamesourcefileattribute SourceFile
-keepattributes SourceFile,LineNumberTable,*Annotation*,Signature,InnerClasses,EnclosingMethod,Exceptions,JavascriptInterface

# Keep ChibiMate app entrypoints, services, receivers, storage, and WebView JS bridge intact
-keep class com.wilson.chibimate.** { *; }

# Keep WebView @JavascriptInterface methods globally
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Fix Room / WorkManager / AndroidX Startup reflective instantiation (WorkDatabase_Impl.<init>)
-keep class * extends androidx.room.RoomDatabase {
    public <init>();
    *;
}
-keep class androidx.room.** { *; }
-keep class androidx.work.** { *; }
-keep class androidx.startup.** { *; }

# Keep Parcelable & VersionedParcelable implementations safe
-keep class * implements androidx.versionedparcelable.VersionedParcelable {
    public <init>();
    *;
}

# Silence benign optional warnings
-dontwarn org.chromium.support_lib_boundary.**
-dontwarn com.google.errorprone.annotations.**
