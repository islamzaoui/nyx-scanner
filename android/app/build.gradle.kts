plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.kapt")
}

val lynxVersion = "4.2.0"
val cameraVersion = "1.4.2"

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
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        ndk { abiFilters += "arm64-v8a" }
    }

    buildFeatures {
        buildConfig = true
    }

    // Three apps that install side by side: `bun dev` runs dev, `bun preview` debug,
    // `bun preview --release` release.
    buildTypes {
        debug {
            applicationIdSuffix = ".debug"
            manifestPlaceholders["appLabel"] = "NyxScanner (debug)"
            buildConfigField("String", "BUNDLE_URL", "\"main.lynx.bundle\"")
        }
        // The dev client loads the bundle from `bun dev`, reached over USB through `adb reverse`.
        create("dev") {
            initWith(getByName("debug"))
            applicationIdSuffix = ".dev"
            matchingFallbacks += "debug"
            manifestPlaceholders["appLabel"] = "NyxScanner (dev)"
            buildConfigField("String", "BUNDLE_URL", "\"http://localhost:3000/main.lynx.bundle\"")
        }
        release {
            manifestPlaceholders["appLabel"] = "NyxScanner"
            buildConfigField("String", "BUNDLE_URL", "\"main.lynx.bundle\"")
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            // TODO: replace with a private key before distributing the APK.
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    // Dev shares the debug build's DevTool, manifest and resources.
    sourceSets["dev"].setRoot("src/debug")
    // Dev has no packaged bundle: it always loads from the dev server.
    for (packaged in listOf("debug", "release")) {
        sourceSets[packaged].assets.srcDir(bundleAssets)
    }
}

for (packaged in listOf("Debug", "Release")) {
    tasks.matching { it.name == "pre${packaged}Build" }.configureEach {
        dependsOn(copyLynxBundle)
    }
}

dependencies {
    implementation("androidx.appcompat:appcompat:1.7.1")
    implementation("androidx.core:core-splashscreen:1.0.1")

    implementation("androidx.camera:camera-camera2:$cameraVersion")
    implementation("androidx.camera:camera-lifecycle:$cameraVersion")
    implementation("androidx.camera:camera-view:$cameraVersion")
    implementation("androidx.exifinterface:exifinterface:1.4.1")
    implementation("org.opencv:opencv:4.12.0")
    // Already on the runtime classpath; CameraX signatures need it at compile time.
    implementation("com.google.guava:guava:31.1-android")

    implementation("org.lynxsdk.lynx:lynx:$lynxVersion")
    implementation("org.lynxsdk.lynx:lynx-jssdk:$lynxVersion")
    implementation("org.lynxsdk.lynx:lynx-trace:$lynxVersion")
    implementation("org.lynxsdk.lynx:primjs:4.2.1")
    // The app uses the input and svg elements; leave out the heavy ones it does not.
    implementation("org.lynxsdk.lynx:xelement:$lynxVersion") {
        for (unused in listOf("animax", "video", "webview", "markdown")) {
            exclude(group = "org.lynxsdk.lynx", module = "xelement-$unused")
        }
        for (unused in listOf("animax-sdk", "animax-napi", "animax-textra")) {
            exclude(group = "org.lynxsdk.lynx", module = unused)
        }
    }
    compileOnly("org.lynxsdk.lynx:lynx-processor:$lynxVersion")
    kapt("org.lynxsdk.lynx:lynx-processor:$lynxVersion")

    implementation("org.lynxsdk.lynx:lynx-service-log:$lynxVersion")
    implementation("org.lynxsdk.lynx:lynx-service-http:$lynxVersion")
    implementation("org.lynxsdk.lynx:lynx-service-image:$lynxVersion")
    implementation("com.squareup.okhttp3:okhttp:4.9.0")
    implementation("com.facebook.fresco:fresco:2.3.0")

    // DevTool is what `agent-lynx` connects to. Dev and debug builds only.
    for (config in listOf("debugImplementation", "devImplementation")) {
        config("org.lynxsdk.lynx:lynx-devtool:$lynxVersion")
        config("org.lynxsdk.lynx:lynx-service-devtool:$lynxVersion")
    }

    testImplementation("junit:junit:4.13.2")
    androidTestImplementation("androidx.test:runner:1.6.2")
    androidTestImplementation("androidx.test.ext:junit:1.2.1")
}
