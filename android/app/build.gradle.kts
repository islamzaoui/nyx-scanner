plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.kapt")
}

// The version is set by Tegami in the root package.json; versionCode is derived from it, so
// 1.2.3 becomes 1_002_003. Prerelease suffixes are dropped.
val appVersion = (groovy.json.JsonSlurper().parse(rootProject.file("../package.json")) as Map<*, *>)["version"] as String
val appVersionCode = appVersion.substringBefore('-').split('.').map(String::toInt)
    .let { (major, minor, patch) -> (major * 1_000_000 + minor * 1_000 + patch).coerceAtLeast(1) }

// Release builds are signed with the key these point at; without them they fall back to the debug key.
// A relative NYX_KEYSTORE_FILE (as in .env) is resolved from the repo root.
val releaseKeystore = System.getenv("NYX_KEYSTORE_FILE")?.takeIf(String::isNotBlank)
    ?.let { rootProject.projectDir.parentFile.resolve(it) }

val lynxVersion = "4.2.0"
val cameraVersion = "1.4.2"

// The JS bundle and the static files it refers to (as `asset:///static/...`, see lynx.config.ts)
// are built by `bun run build` and packaged as APK assets.
val lynxDist = rootProject.file("../dist")
val lynxBundle = lynxDist.resolve("main.lynx.bundle")
val bundleAssets = layout.buildDirectory.dir("generated/lynxAssets")

val copyLynxBundle by tasks.registering(Sync::class) {
    from(lynxDist) {
        include("main.lynx.bundle", "static/**")
    }
    into(bundleAssets)
    doFirst {
        check(lynxBundle.exists()) { "Missing $lynxBundle. Run `bun run build` first." }
    }
}

// lynx-processor does not declare itself incremental, so every Kotlin change reran it over the whole
// module. Kapt only reads that declaration from inside the processor's own jar, so this repackages
// the jar with kapt/META-INF/gradle/incremental.annotation.processors added. Its processors record no
// originating elements, which rules out "isolating"; "aggregating" still lets kapt skip them when no
// annotated source changed.
val lynxProcessor: Configuration by configurations.creating { isTransitive = false }
val incrementalLynxProcessor by tasks.registering(Jar::class) {
    archiveFileName.set("lynx-processor-incremental.jar")
    destinationDirectory.set(layout.buildDirectory.dir("kaptProcessors"))
    // A byte-identical jar on every run, so kapt never sees a changed processor and reruns everything.
    isPreserveFileTimestamps = false
    isReproducibleFileOrder = true
    from(lynxProcessor.elements.map { jars -> jars.map { zipTree(it) } })
    from("kapt")
}

android {
    namespace = "dev.islamzaoui.nyxscanner"
    compileSdk = 36

    defaultConfig {
        applicationId = "dev.islamzaoui.nyxscanner"
        minSdk = 24
        targetSdk = 36
        versionCode = appVersionCode
        versionName = appVersion
        ndk { abiFilters += "arm64-v8a" }
    }

    buildFeatures {
        buildConfig = true
    }

    // The APK is downloaded straight from GitHub releases, so compress the native libraries (most of
    // its size). Android then extracts them at install, which takes more storage on the phone.
    packaging {
        jniLibs.useLegacyPackaging = true
        // Ours, from src/main/jniLibs, wins over the full one in org.opencv:opencv (see scripts/opencv.ts).
        jniLibs.pickFirsts += "lib/arm64-v8a/libopencv_java4.so"
    }

    signingConfigs {
        if (releaseKeystore != null) {
            create("release") {
                storeFile = file(releaseKeystore)
                storePassword = System.getenv("NYX_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("NYX_KEY_ALIAS")
                keyPassword = System.getenv("NYX_KEY_PASSWORD")
            }
        }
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
            signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")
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
    // Its native library is replaced by a trimmed build: run `bun run opencv` after changing the version.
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
    lynxProcessor("org.lynxsdk.lynx:lynx-processor:$lynxVersion")
    kapt(files(incrementalLynxProcessor))
    // lynx-processor's runtime dependencies, minus auto-service: that one only builds the processor,
    // and on the kapt path it is one more processor that is not incremental.
    kapt("com.squareup:javapoet:1.11.1")
    kapt("androidx.annotation:annotation:1.0.0")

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
}
