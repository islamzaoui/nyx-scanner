// `bun run opencv`: rebuilds the trimmed libopencv_java4.so that the app packages.
//
// The library in the org.opencv:opencv package holds every module and is over half of the APK.
// This one has the same version, compiler flags and ARM optimisations, but only the core and
// imgproc functions the app calls. Run it again after calling a new OpenCV function or updating
// OpenCV. Needs git, python3, and the SDK's cmake and NDK packages named below.
import { dirname, join } from "node:path"
import { $ } from "bun"
import { root, run } from "./android.ts"
import { calledSymbols, opencvLibrary } from "./opencv-symbols.ts"

// Keep in step with org.opencv:opencv in android/app/build.gradle.kts, which provides the Java side.
const version = "4.12.0"
const minSdk = 24

const sdk = Bun.env.ANDROID_HOME ?? join(Bun.env.HOME ?? "", "Android/Sdk")
const cmake = join(sdk, "cmake/3.22.1/bin")
const ndk = join(sdk, "ndk/27.1.12297006")
const llvm = join(ndk, "toolchains/llvm/prebuilt/linux-x86_64/bin")

const work = Bun.env.OPENCV_BUILD_DIR ?? join(root, "android/build/opencv")
const source = join(work, "opencv")
const build = join(work, "build")

await $`mkdir -p ${work} ${dirname(opencvLibrary)}`
if (!(await Bun.file(join(source, "CMakeLists.txt")).exists()))
	await run(
		$`git clone --quiet --depth 1 -b ${version} https://github.com/opencv/opencv.git ${source}`
	)

const options = {
	CMAKE_MAKE_PROGRAM: join(cmake, "ninja"),
	CMAKE_TOOLCHAIN_FILE: join(ndk, "build/cmake/android.toolchain.cmake"),
	CMAKE_BUILD_TYPE: "Release",
	ANDROID_ABI: "arm64-v8a",
	ANDROID_PLATFORM: `android-${minSdk}`,
	ANDROID_STL: "c++_shared",
	ANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES: "ON",
	BUILD_LIST: "core,imgproc,java_bindings_generator",
	BUILD_SHARED_LIBS: "OFF",
	BUILD_ANDROID_PROJECTS: "OFF",
	BUILD_ANDROID_EXAMPLES: "OFF",
	BUILD_TESTS: "OFF",
	BUILD_PERF_TESTS: "OFF",
	// As in the official build, so results and speed stay the same.
	WITH_TBB: "ON",
	BUILD_TBB: "ON",
	WITH_KLEIDICV: "ON",
	WITH_CAROTENE: "ON",
	WITH_ITT: "OFF",
	CV_TRACE: "OFF"
}
const flags = Object.entries(options).map(
	([name, value]) => `-D${name}=${value}`
)
await run($`${join(cmake, "cmake")} -S ${source} -B ${build} -GNinja ${flags}`)
await run(
	$`${join(cmake, "ninja")} -C ${build} opencv_core opencv_imgproc gen_opencv_java_source`
)

// Only these stay visible; the linker drops all code they do not reach.
const exports = join(build, "exports.map")
await Bun.write(
	exports,
	`{
	global:
		JNI_OnLoad;
		Java_org_opencv_core_Mat_*;
		Java_org_opencv_android_Utils_*;
		${(await calledSymbols()).map((symbol) => `${symbol}*;`).join("\n\t\t")}
	local: *;
};
`
)

const jni = join(source, "modules/java/generator/src/cpp")
const generated = join(build, "modules/java_bindings_generator/gen/cpp")
const includes = [
	jni,
	generated,
	build,
	join(source, "modules/core/include"),
	join(source, "modules/imgproc/include"),
	join(source, "modules/core/misc/java/src/cpp")
].map((path) => `-I${path}`)
const sources = [
	...["Mat", "converters", "jni_part", "opencv_java", "utils"].map((name) =>
		join(jni, `${name}.cpp`)
	),
	join(source, "modules/core/misc/java/src/cpp/core_manual.cpp")
]
const modules = ["imgproc", "core"].map((name) =>
	join(build, `lib/arm64-v8a/libopencv_${name}.a`)
)
const thirdParty = [
	"tegra_hal",
	"kleidicv_hal",
	"kleidicv_thread",
	"kleidicv",
	"tbb",
	"cpufeatures"
].map((name) => join(build, `3rdparty/lib/arm64-v8a/lib${name}.a`))

const compile = [
	`--target=aarch64-linux-android${minSdk}`,
	...["-shared", "-s", "-O3", "-DNDEBUG", "-std=c++11", "-fsigned-char"],
	...["-ffunction-sections", "-fdata-sections", "-fstack-protector-strong"],
	...["-fvisibility=hidden", "-fvisibility-inlines-hidden"]
]
const link = [
	...["-Wl,--start-group", ...modules, ...thirdParty, "-Wl,--end-group"],
	...["-Wl,--gc-sections", "-Wl,--no-undefined", "-Wl,--as-needed"],
	"-Wl,-z,max-page-size=16384",
	`-Wl,--version-script=${exports}`,
	"-Wl,-soname,libopencv_java4.so",
	...["-ljnigraphics", "-llog", "-ldl", "-lz", "-lm"]
]
await run(
	$`${join(llvm, "clang++")} ${compile} ${includes} ${sources} ${link} -o ${opencvLibrary}`
)
console.log(`\nBuilt ${opencvLibrary} (${Bun.file(opencvLibrary).size} bytes)`)
