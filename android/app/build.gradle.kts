plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val lynxVersion = "4.2.0"

// The JS bundle is built by `bun run build` and packaged as an APK asset.
val lynxBundle = rootProject.file("../dist/main.lynx.bundle")
val bundleAssets = layout.buildDirectory.dir("generated/lynxAssets")

val copyLynxBundle by tasks.registering(Sync::class) {
    from(lynxBundle)
    into(bundleAssets)
    doFirst {
        check(lynxBundle.exists()) { "Missing $lynxBundle. Run `bun run build` first." }
    }
}

android {
    namespace = "com.nyx.scanner"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.nyx.scanner"
        minSdk = 24
        targetSdk = 36
        versionCode = 1
        versionName = "0.1.0"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    sourceSets["main"].assets.srcDir(bundleAssets)
}

tasks.named("preBuild") {
    dependsOn(copyLynxBundle)
}

dependencies {
    implementation("androidx.appcompat:appcompat:1.7.1")
    implementation("androidx.core:core-splashscreen:1.0.1")

    implementation("org.lynxsdk.lynx:lynx:$lynxVersion")
    implementation("org.lynxsdk.lynx:lynx-jssdk:$lynxVersion")
    implementation("org.lynxsdk.lynx:lynx-trace:$lynxVersion")
    implementation("org.lynxsdk.lynx:primjs:4.2.1")
    implementation("org.lynxsdk.lynx:xelement:$lynxVersion")

    implementation("org.lynxsdk.lynx:lynx-service-log:$lynxVersion")
    implementation("org.lynxsdk.lynx:lynx-service-http:$lynxVersion")
    implementation("org.lynxsdk.lynx:lynx-service-image:$lynxVersion")
    implementation("com.squareup.okhttp3:okhttp:4.9.0")
    implementation("com.facebook.fresco:fresco:2.3.0")

    // DevTool is what `agent-lynx` connects to. Debug builds only.
    debugImplementation("org.lynxsdk.lynx:lynx-devtool:$lynxVersion")
    debugImplementation("org.lynxsdk.lynx:lynx-service-devtool:$lynxVersion")
}
