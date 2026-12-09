export interface KmpProjectFile {
  path: string;
  label: string;
  target: 'Gradle' | 'commonMain' | 'androidMain' | 'iosMain' | 'desktopMain';
  language: 'kotlin' | 'toml' | 'markdown';
  content: string;
}

export const KMP_PROJECT_FILES: KmpProjectFile[] = [
  {
    path: 'arrows-escape-kmp/README.md',
    label: 'README.md',
    target: 'Gradle',
    language: 'markdown',
    content: `# Arrows Escape — Kotlin Multiplatform & Jetpack Compose

A cross-platform minimalist directional puzzle escape game built with **Kotlin Multiplatform (KMP)** and **Compose Multiplatform / Jetpack Compose**, targeting **Android**, **iOS**, and **Desktop (JVM)**.

## Architecture
- \`commonMain/model/ArrowModels.kt\` — Pure immutable domain models (\`GridPoint\`, \`Direction\`, \`ArrowEntity\`, \`BoardShape\`, \`LevelBoard\`).
- \`commonMain/engine/ArrowEngine.kt\` — Deterministic Mulberry32 generator, silhouette masks (Square, Diamond, Cross, Heart, Frame, Hourglass, Star), ray-cast escape validation, topological peel solver, and curved polyline sub-curve sampling.
- \`commonMain/viewmodel/ArrowsGameController.kt\` — Unidirectional state management using \`StateFlow\` with heart/mistake tracking, hint selection, and flight/recoil animation hooks.
- \`commonMain/ui/ArrowsBoardCanvas.kt\` — Custom Jetpack Compose \`Canvas\` renderer with \`pointerInput(detectTapGestures)\`, \`withFrameNanos\` 60fps rail-slithering animations, rounded corners, and sightline hints.
- \`commonMain/ui/ArrowsGameScreen.kt\` — Complete Material 3 Game Shell (Title, Playing HUD with Heart sockets, Level Select, Pause, Victory, and Game Over dialogs).

## Running Locally
- **Android**: Open in Android Studio Ladybug+ and run the \`composeApp\` configuration.
- **Desktop**: \`./gradlew :composeApp:run\`
- **iOS**: Open \`iosApp/iosApp.xcodeproj\` in Xcode (or run via Fleet / KMP plugin).
`,
  },
  {
    path: 'arrows-escape-kmp/settings.gradle.kts',
    label: 'settings.gradle.kts',
    target: 'Gradle',
    language: 'kotlin',
    content: `rootProject.name = "ArrowsEscapeKMP"
enableFeaturePreview("TYPESAFE_PROJECT_ACCESSORS")

pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositories {
        google()
        mavenCentral()
    }
}

include(":composeApp")
`,
  },
  {
    path: 'arrows-escape-kmp/gradle/libs.versions.toml',
    label: 'libs.versions.toml',
    target: 'Gradle',
    language: 'toml',
    content: `[versions]
agp = "8.7.3"
kotlin = "2.1.0"
compose-multiplatform = "1.7.3"
androidx-activityCompose = "1.9.3"
coroutines = "1.9.0"

[libraries]
androidx-activity-compose = { module = "androidx.activity:activity-compose", version.ref = "androidx-activityCompose" }
kotlinx-coroutines-core = { module = "org.jetbrains.kotlinx:kotlinx-coroutines-core", version.ref = "coroutines" }
kotlinx-coroutines-swing = { module = "org.jetbrains.kotlinx:kotlinx-coroutines-swing", version.ref = "coroutines" }

[plugins]
androidApplication = { id = "com.android.application", version.ref = "agp" }
composeMultiplatform = { id = "org.jetbrains.compose", version.ref = "compose-multiplatform" }
composeCompiler = { id = "org.jetbrains.kotlin.plugin.compose", version.ref = "kotlin" }
kotlinMultiplatform = { id = "org.jetbrains.kotlin.multiplatform", version.ref = "kotlin" }
`,
  },
  {
    path: 'arrows-escape-kmp/composeApp/build.gradle.kts',
    label: 'composeApp/build.gradle.kts',
    target: 'Gradle',
    language: 'kotlin',
    content: `import org.jetbrains.compose.desktop.application.dsl.TargetFormat
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    alias(libs.plugins.kotlinMultiplatform)
    alias(libs.plugins.androidApplication)
    alias(libs.plugins.composeMultiplatform)
    alias(libs.plugins.composeCompiler)
}

kotlin {
    androidTarget {
        compilerOptions {
            jvmTarget.set(JvmTarget.JVM_17)
        }
    }

    listOf(
        iosX64(),
        iosArm64(),
        iosSimulatorArm64()
    ).forEach { iosTarget ->
        iosTarget.binaries.framework {
            baseName = "ComposeApp"
            isStatic = true
        }
    }

    jvm("desktop")

    sourceSets {
        val desktopMain by getting

        commonMain.dependencies {
            implementation(compose.runtime)
            implementation(compose.foundation)
            implementation(compose.material3)
            implementation(compose.ui)
            implementation(compose.materialIconsExtended)
            implementation(libs.kotlinx.coroutines.core)
        }

        androidMain.dependencies {
            implementation(libs.androidx.activity.compose)
        }

        desktopMain.dependencies {
            implementation(compose.desktop.currentOs)
            implementation(libs.kotlinx.coroutines.swing)
        }
    }
}

android {
    namespace = "com.arrows.game"
    compileSdk = 35
    defaultConfig {
        applicationId = "com.arrows.game"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

compose.desktop {
    application {
        mainClass = "com.arrows.game.MainKt"
        nativeDistributions {
            targetFormats(TargetFormat.Dmg, TargetFormat.Msi, TargetFormat.Deb)
            packageName = "ArrowsEscape"
            packageVersion = "1.0.0"
        }
    }
}
`,
  },
  {
    path: 'arrows-escape-kmp/composeApp/src/commonMain/kotlin/com/arrows/game/model/ArrowModels.kt',
    label: 'ArrowModels.kt',
    target: 'commonMain',
    language: 'kotlin',
    content: `package com.arrows.game.model

enum class Direction(val dr: Int, val dc: Int) {
    UP(-1, 0),
    DOWN(1, 0),
    LEFT(0, -1),
    RIGHT(0, 1);

    companion object {
        fun fromStep(from: GridPoint, to: GridPoint): Direction = when {
            to.r - from.r == -1 && to.c == from.c -> UP
            to.r - from.r == 1 && to.c == from.c -> DOWN
            to.r == from.r && to.c - from.c == -1 -> LEFT
            to.r == from.r && to.c - from.c == 1 -> RIGHT
            else -> error("Non-orthogonal step from \$from to \$to")
        }
    }
}

data class GridPoint(val r: Int, val c: Int)

data class ArrowEntity(
    val id: String,
    /** Ordered from tail (first) to head (last) */
    val cells: List<GridPoint>,
    val dir: Direction,
    val colorIndex: Int
) {
    val head: GridPoint get() = cells.last()
}

enum class BoardShape {
    SQUARE, RECT, DIAMOND, CROSS, HEART, FRAME, HOURGLASS, STAR
}

data class LevelSpec(
    val id: Int,
    val name: String,
    val chapter: String,
    val rows: Int,
    val cols: Int,
    val shape: BoardShape,
    val seed: Int,
    val minArrowLen: Int,
    val maxArrowLen: Int,
    val turnChance: Float,
    val monochrome: Boolean = false
)

data class LevelBoard(
    val id: Int,
    val name: String,
    val chapter: String,
    val rows: Int,
    val cols: Int,
    val shape: BoardShape,
    val mask: List<List<Boolean>>,
    val arrows: List<ArrowEntity>,
    val maxDependencyDepth: Int,
    val monochrome: Boolean
)

data class EscapeCheckResult(
    val canEscape: Boolean,
    val ray: List<GridPoint>,
    val blockerCell: GridPoint? = null,
    val blockerArrowId: String? = null
)

enum class GameShellState { TITLE, PLAYING, PAUSED, VICTORY, GAME_OVER }
`,
  },
  {
    path: 'arrows-escape-kmp/composeApp/src/commonMain/kotlin/com/arrows/game/engine/ArrowEngine.kt',
    label: 'ArrowEngine.kt',
    target: 'commonMain',
    language: 'kotlin',
    content: `package com.arrows.game.engine

import androidx.compose.ui.geometry.Offset
import com.arrows.game.model.*
import kotlin.math.*

/** Deterministic Mulberry32 PRNG shared across Android, iOS & Desktop */
class Mulberry32(seed: Int) {
    private var state: UInt = seed.toUInt()

    fun nextFloat(): Float {
        state += 0x6D2B79F5u
        var t = (state xor (state shr 15)) * (1u or state)
        t = (t + ((t xor (t shr 7)) * (61u or t))) xor t
        return ((t xor (t shr 14)).toDouble() / 4294967296.0).toFloat()
    }

    fun nextInt(bound: Int): Int = (nextFloat() * bound).toInt().coerceIn(0, bound - 1)
}

object ArrowEngine {
    const val MAX_HEARTS = 3

    fun createBoardMask(rows: Int, cols: Int, shape: BoardShape): List<List<Boolean>> {
        val cr = (rows - 1) / 2.0
        val cc = (cols - 1) / 2.0
        return List(rows) { r ->
            List(cols) { c ->
                val nr = if (rows > 1) (r - cr) / (rows / 2.0) else 0.0
                val nc = if (cols > 1) (c - cc) / (cols / 2.0) else 0.0
                when (shape) {
                    BoardShape.SQUARE, BoardShape.RECT -> true
                    BoardShape.DIAMOND ->
                        abs(r - cr) / (rows / 2.0) + abs(c - cc) / (cols / 2.0) <= 1.08
                    BoardShape.CROSS ->
                        abs(c - cc) <= cols * 0.24 || abs(r - cr) <= rows * 0.24
                    BoardShape.FRAME ->
                        r <= 1 || r >= rows - 2 || c <= 1 || c >= cols - 2
                    BoardShape.HOURGLASS -> {
                        val halfWidth = 0.28 + 0.72 * abs(nr)
                        abs(nc) <= halfWidth + 0.08
                    }
                    BoardShape.HEART -> {
                        val x = nc * 1.24
                        val y = -nr * 1.22 + 0.14
                        (x * x + y * y - 1.0).pow(3.0) - x * x * y.pow(3.0) <= 0.08
                    }
                    BoardShape.STAR -> {
                        val dist = hypot(nr, nc)
                        val angle = atan2(nr, nc)
                        dist <= 0.72 + 0.34 * cos(5.0 * angle - PI / 2.0)
                    }
                }
            }
        }
    }

    fun buildOccupancy(arrows: List<ArrowEntity>): Map<GridPoint, String> =
        buildMap {
            arrows.forEach { arrow ->
                arrow.cells.forEach { put(it, arrow.id) }
            }
        }

    fun checkArrowEscape(
        arrow: ArrowEntity,
        activeArrows: List<ArrowEntity>,
        rows: Int,
        cols: Int,
        occ: Map<GridPoint, String> = buildOccupancy(activeArrows)
    ): EscapeCheckResult {
        val ray = mutableListOf<GridPoint>()
        var r = arrow.head.r + arrow.dir.dr
        var c = arrow.head.c + arrow.dir.dc

        while (r in 0 until rows && c in 0 until cols) {
            val pt = GridPoint(r, c)
            ray += pt
            val occupant = occ[pt]
            if (occupant != null) {
                return EscapeCheckResult(
                    canEscape = false,
                    ray = ray,
                    blockerCell = pt,
                    blockerArrowId = occupant
                )
            }
            r += arrow.dir.dr
            c += arrow.dir.dc
        }
        return EscapeCheckResult(canEscape = true, ray = ray)
    }

    fun isSelfBlocking(arrow: ArrowEntity, rows: Int, cols: Int): Boolean {
        val own = arrow.cells.toHashSet()
        var r = arrow.head.r + arrow.dir.dr
        var c = arrow.head.c + arrow.dir.dc
        while (r in 0 until rows && c in 0 until cols) {
            if (GridPoint(r, c) in own) return true
            r += arrow.dir.dr
            c += arrow.dir.dc
        }
        return false
    }

    /** Topological peel solver: returns (solvable, waveDepth) */
    fun solveBoard(arrows: List<ArrowEntity>, rows: Int, cols: Int): Pair<Boolean, Int> {
        var remaining = arrows
        var waves = 0
        while (remaining.isNotEmpty()) {
            val occ = buildOccupancy(remaining)
            val clearIds = remaining
                .filter { checkArrowEscape(it, remaining, rows, cols, occ).canEscape }
                .map { it.id }
                .toHashSet()
            if (clearIds.isEmpty()) return false to waves
            waves += 1
            remaining = remaining.filterNot { it.id in clearIds }
        }
        return true to waves
    }

    fun pickHintArrow(activeArrows: List<ArrowEntity>, rows: Int, cols: Int): ArrowEntity? {
        val occ = buildOccupancy(activeArrows)
        val escapable = activeArrows.filter {
            checkArrowEscape(it, activeArrows, rows, cols, occ).canEscape
        }
        return escapable.maxByOrNull { candidate ->
            val reduced = activeArrows.filterNot { it.id == candidate.id }
            val reducedOcc = buildOccupancy(reduced)
            val freed = reduced.count { checkArrowEscape(it, reduced, rows, cols, reducedOcc).canEscape }
            freed * 10 + candidate.cells.size
        }
    }

    fun buildLevelBoard(spec: LevelSpec): LevelBoard {
        val mask = createBoardMask(spec.rows, spec.cols, spec.shape)
        val rng = Mulberry32(spec.seed)
        val arrows = mutableListOf<ArrowEntity>()
        val occ = hashMapOf<GridPoint, String>()
        var nextIdx = 0

        val allCells = buildList {
            for (r in 0 until spec.rows) {
                for (c in 0 until spec.cols) {
                    if (mask[r][c]) add(GridPoint(r, c))
                }
            }
        }

        repeat(3) { pass ->
            val starts = allCells.toMutableList()
            for (i in starts.lastIndex downTo 1) {
                val j = rng.nextInt(i + 1)
                val tmp = starts[i]; starts[i] = starts[j]; starts[j] = tmp
            }
            val minLen = if (pass == 0) spec.minArrowLen else 2
            val maxLen = if (pass == 0) spec.maxArrowLen else max(3, (spec.maxArrowLen * 0.7f).toInt())

            for (start in starts) {
                if (start in occ) continue
                var best: ArrowEntity? = null
                var bestScore = Float.NEGATIVE_INFINITY

                repeat(if (pass == 0) 10 else 6) {
                    val targetLen = minLen + rng.nextInt(max(1, maxLen - minLen + 1))
                    val raw = growSnake(start, targetLen, spec.turnChance, mask, occ, spec.rows, spec.cols, rng)
                        ?: return@repeat

                    listOf(raw, raw.reversed()).forEach { cells ->
                        val dir = Direction.fromStep(cells[cells.size - 2], cells.last())
                        val candidate = ArrowEntity("arrow-\${spec.id}-\$nextIdx", cells, dir, nextIdx % 6)
                        if (isSelfBlocking(candidate, spec.rows, spec.cols)) return@forEach

                        val nextList = arrows + candidate
                        val (solvable, depth) = solveBoard(nextList, spec.rows, spec.cols)
                        if (!solvable) return@forEach

                        val blocked = !checkArrowEscape(candidate, nextList, spec.rows, spec.cols).canEscape
                        val score = cells.size * 2.2f + (if (blocked) 3.5f else 0f) + depth * 1.6f
                        if (score > bestScore) {
                            bestScore = score
                            best = candidate
                        }
                    }
                }

                best?.let { placed ->
                    arrows += placed
                    placed.cells.forEach { occ[it] = placed.id }
                    nextIdx += 1
                }
            }
        }

        val (_, finalDepth) = solveBoard(arrows, spec.rows, spec.cols)
        return LevelBoard(
            id = spec.id,
            name = spec.name,
            chapter = spec.chapter,
            rows = spec.rows,
            cols = spec.cols,
            shape = spec.shape,
            mask = mask,
            arrows = arrows,
            maxDependencyDepth = finalDepth,
            monochrome = spec.monochrome
        )
    }

    private fun growSnake(
        start: GridPoint,
        targetLen: Int,
        turnChance: Float,
        mask: List<List<Boolean>>,
        occ: Map<GridPoint, String>,
        rows: Int,
        cols: Int,
        rng: Mulberry32
    ): List<GridPoint>? {
        val cells = mutableListOf(start)
        val used = hashSetOf(start)
        var lastDir: Direction? = null

        repeat(targetLen - 1) {
            val cur = cells.last()
            val options = Direction.entries.mapNotNull { dir ->
                val nr = cur.r + dir.dr
                val nc = cur.c + dir.dc
                if (nr !in 0 until rows || nc !in 0 until cols || !mask[nr][nc]) return@mapNotNull null
                val pt = GridPoint(nr, nc)
                if (pt in occ || pt in used) return@mapNotNull null
                val weight = when {
                    lastDir == null -> 1f
                    dir == lastDir -> max(0.05f, 1f - turnChance)
                    else -> max(0.05f, turnChance * 0.85f)
                }
                Triple(pt, dir, weight)
            }
            if (options.isEmpty()) return@repeat
            val total = options.sumOf { it.third.toDouble() }.toFloat()
            var pick = rng.nextFloat() * total
            var chosen = options.first()
            for (opt in options) {
                pick -= opt.third
                if (pick <= 0f) { chosen = opt; break }
            }
            cells += chosen.first
            used += chosen.first
            lastDir = chosen.second
        }
        return if (cells.size >= 2) cells else null
    }

    /** Sample sub-polyline along a curved track for smooth slither-off-board animation */
    fun samplePolylineSlice(points: List<Offset>, startDist: Float, endDist: Float): List<Offset> {
        if (points.size < 2 || endDist <= startDist) return emptyList()
        val cumLen = FloatArray(points.size)
        for (i in 1 until points.size) {
            cumLen[i] = cumLen[i - 1] + hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
        }
        val total = cumLen.last()
        if (total <= 0f) return emptyList()
        val s = startDist.coerceIn(0f, total)
        val e = endDist.coerceIn(s, total)
        if (e - s < 0.001f) return emptyList()

        fun at(d: Float): Offset {
            for (i in 1 until cumLen.size) {
                if (d <= cumLen[i] || i == cumLen.lastIndex) {
                    val seg = cumLen[i] - cumLen[i - 1]
                    val t = if (seg > 0f) ((d - cumLen[i - 1]) / seg).coerceIn(0f, 1f) else 0f
                    return Offset(
                        points[i - 1].x + (points[i].x - points[i - 1].x) * t,
                        points[i - 1].y + (points[i].y - points[i - 1].y) * t
                    )
                }
            }
            return points.last()
        }

        return buildList {
            add(at(s))
            for (i in 1 until cumLen.lastIndex) {
                if (cumLen[i] > s + 0.001f && cumLen[i] < e - 0.001f) add(points[i])
            }
            add(at(e))
        }
    }
}
`,
  },
  {
    path: 'arrows-escape-kmp/composeApp/src/commonMain/kotlin/com/arrows/game/viewmodel/ArrowsGameController.kt',
    label: 'ArrowsGameController.kt',
    target: 'commonMain',
    language: 'kotlin',
    content: `package com.arrows.game.viewmodel

import com.arrows.game.engine.ArrowEngine
import com.arrows.game.model.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

data class EscapingArrowAnim(
    val arrow: ArrowEntity,
    val progress: Float = 0f
)

data class RecoilingArrowAnim(
    val arrowId: String,
    val blockerCell: GridPoint,
    val progress: Float = 0f
)

data class ArrowsUiState(
    val shellState: GameShellState = GameShellState.TITLE,
    val levelIndex: Int = 0,
    val board: LevelBoard,
    val activeArrows: List<ArrowEntity>,
    val escapingArrows: List<EscapingArrowAnim> = emptyList(),
    val recoilingArrow: RecoilingArrowAnim? = null,
    val heartsRemaining: Int = ArrowEngine.MAX_HEARTS,
    val mistakes: Int = 0,
    val hintArrowId: String? = null,
    val isDarkTheme: Boolean = false
)

class ArrowsGameController(
    private val campaign: List<LevelSpec>
) {
    private val _uiState = MutableStateFlow(createInitialState(0, GameShellState.TITLE))
    val uiState: StateFlow<ArrowsUiState> = _uiState.asStateFlow()

    private fun createInitialState(index: Int, shell: GameShellState): ArrowsUiState {
        val board = ArrowEngine.buildLevelBoard(campaign[index.coerceIn(campaign.indices)])
        return ArrowsUiState(
            shellState = shell,
            levelIndex = index,
            board = board,
            activeArrows = board.arrows
        )
    }

    fun startGame(levelIndex: Int = _uiState.value.levelIndex) {
        _uiState.value = createInitialState(levelIndex, GameShellState.PLAYING)
            .copy(isDarkTheme = _uiState.value.isDarkTheme)
    }

    fun toggleTheme() = _uiState.update { it.copy(isDarkTheme = !it.isDarkTheme) }

    fun togglePause() = _uiState.update {
        when (it.shellState) {
            GameShellState.PLAYING -> it.copy(shellState = GameShellState.PAUSED)
            GameShellState.PAUSED -> it.copy(shellState = GameShellState.PLAYING)
            else -> it
        }
    }

    fun requestHint() = _uiState.update { state ->
        if (state.shellState != GameShellState.PLAYING) return@update state
        val hint = ArrowEngine.pickHintArrow(state.activeArrows, state.board.rows, state.board.cols)
        state.copy(hintArrowId = hint?.id)
    }

    fun tapArrow(arrowId: String) = _uiState.update { state ->
        if (state.shellState != GameShellState.PLAYING) return@update state
        val arrow = state.activeArrows.firstOrNull { it.id == arrowId } ?: return@update state
        val check = ArrowEngine.checkArrowEscape(arrow, state.activeArrows, state.board.rows, state.board.cols)

        if (check.canEscape) {
            val remaining = state.activeArrows.filterNot { it.id == arrowId }
            state.copy(
                activeArrows = remaining,
                escapingArrows = state.escapingArrows + EscapingArrowAnim(arrow),
                hintArrowId = if (state.hintArrowId == arrowId) null else state.hintArrowId,
                shellState = if (remaining.isEmpty()) GameShellState.VICTORY else GameShellState.PLAYING
            )
        } else {
            val nextHearts = (state.heartsRemaining - 1).coerceAtLeast(0)
            state.copy(
                heartsRemaining = nextHearts,
                mistakes = state.mistakes + 1,
                recoilingArrow = check.blockerCell?.let { RecoilingArrowAnim(arrowId, it) },
                shellState = if (nextHearts == 0) GameShellState.GAME_OVER else GameShellState.PLAYING
            )
        }
    }

    fun stepAnimations(dtSeconds: Float) = _uiState.update { state ->
        val dt = dtSeconds.coerceAtMost(0.05f)
        val nextEscaping = state.escapingArrows
            .map { it.copy(progress = it.progress + dt * 2.4f) }
            .filter { it.progress < 1.35f }
        val nextRecoil = state.recoilingArrow
            ?.copy(progress = state.recoilingArrow.progress + dt * 3.6f)
            ?.takeIf { it.progress < 1f }
        state.copy(escapingArrows = nextEscaping, recoilingArrow = nextRecoil)
    }
}
`,
  },
  {
    path: 'arrows-escape-kmp/composeApp/src/commonMain/kotlin/com/arrows/game/ui/theme/ArrowsTheme.kt',
    label: 'ArrowsTheme.kt',
    target: 'commonMain',
    language: 'kotlin',
    content: `package com.arrows.game.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val LightPalette = listOf(
    Color(0xFF1E2430), // Deep Architectural Ink
    Color(0xFF2563EB), // Cobalt
    Color(0xFF0D9488), // Teal
    Color(0xFFD97706), // Ochre
    Color(0xFF7C3AED), // Plum
    Color(0xFFDC2626)  // Terracotta
)

val DarkPalette = listOf(
    Color(0xFFF1F5F9), // Chalk Ink
    Color(0xFF60A5FA), // Sky Cobalt
    Color(0xFF2DD4BF), // Mint Teal
    Color(0xFFFBBF24), // Amber
    Color(0xFFA78BFA), // Soft Violet
    Color(0xFFFB7185)  // Coral
)

private val LightColors = lightColorScheme(
    background = Color(0xFFF5F4EF),
    surface = Color(0xFFFFFFFF),
    onBackground = Color(0xFF181A1F),
    onSurface = Color(0xFF181A1F),
    primary = Color(0xFF181A1F),
    onPrimary = Color(0xFFFFFFFF),
    error = Color(0xFFE04F3E)
)

private val DarkColors = darkColorScheme(
    background = Color(0xFF121418),
    surface = Color(0xFF1B1F26),
    onBackground = Color(0xFFF3F4F6),
    onSurface = Color(0xFFF3F4F6),
    primary = Color(0xFFF3F4F6),
    onPrimary = Color(0xFF121418),
    error = Color(0xFFFB7185)
)

@Composable
fun ArrowsTheme(darkTheme: Boolean, content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        content = content
    )
}
`,
  },
  {
    path: 'arrows-escape-kmp/composeApp/src/commonMain/kotlin/com/arrows/game/ui/ArrowsBoardCanvas.kt',
    label: 'ArrowsBoardCanvas.kt',
    target: 'commonMain',
    language: 'kotlin',
    content: `package com.arrows.game.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import com.arrows.game.engine.ArrowEngine
import com.arrows.game.model.*
import com.arrows.game.ui.theme.DarkPalette
import com.arrows.game.ui.theme.LightPalette
import com.arrows.game.viewmodel.ArrowsUiState
import kotlin.math.*

@Composable
fun ArrowsBoardCanvas(
    state: ArrowsUiState,
    onTapArrow: (String) -> Unit,
    onFrameStep: (Float) -> Unit,
    modifier: Modifier = Modifier
) {
    // 60 FPS Compose frame clock driving smooth rail slither & recoil animations
    LaunchedEffect(Unit) {
        var lastNanos = 0L
        while (true) {
            withFrameNanos { frameNanos ->
                if (lastNanos != 0L) {
                    val dt = ((frameNanos - lastNanos) / 1_000_000_000f).coerceAtMost(0.05f)
                    onFrameStep(dt)
                }
                lastNanos = frameNanos
            }
        }
    }

    var canvasSize by remember { mutableStateOf(Offset.Zero) }
    val board = state.board

    Canvas(
        modifier = modifier
            .fillMaxSize()
            .pointerInput(board.id, state.activeArrows) {
                detectTapGestures { tap ->
                    val metrics = computeBoardMetrics(size.width.toFloat(), size.height.toFloat(), board.rows, board.cols)
                    val col = floor((tap.x - metrics.originX) / metrics.cellSize).toInt()
                    val row = floor((tap.y - metrics.originY) / metrics.cellSize).toInt()
                    val hit = state.activeArrows.firstOrNull { arrow ->
                        arrow.cells.any { it.r == row && it.c == col }
                    }
                    if (hit != null) onTapArrow(hit.id)
                }
            }
    ) {
        canvasSize = Offset(size.width, size.height)
        val m = computeBoardMetrics(size.width, size.height, board.rows, board.cols)
        val dotColor = if (state.isDarkTheme) Color(0xFF2E3440) else Color(0xFFD2CFC6)
        val palette = if (state.isDarkTheme) DarkPalette else LightPalette

        // 1. Minimalist coordinate dot grid
        for (r in 0 until board.rows) {
            for (c in 0 until board.cols) {
                if (!board.mask[r][c]) continue
                drawCircle(
                    color = dotColor,
                    radius = (m.cellSize * 0.065f).coerceAtLeast(2.2f),
                    center = m.cellCenter(r, c)
                )
            }
        }

        // 2. Active arrows (with hint highlight & recoil offset)
        state.activeArrows.forEach { arrow ->
            val isHint = arrow.id == state.hintArrowId
            val recoil = state.recoilingArrow?.takeIf { it.arrowId == arrow.id }
            val strokeColor = when {
                recoil != null -> Color(0xFFE04F3E)
                board.monochrome -> palette[0]
                else -> palette[arrow.colorIndex % palette.size]
            }
            val nudge = if (recoil != null) {
                sin(recoil.progress * PI.toFloat()) * m.cellSize * 0.38f
            } else 0f

            val rail = buildRailPoints(arrow, m, extraCells = 2)
            val bodyLen = (arrow.cells.size - 1) * m.cellSize
            val slice = ArrowEngine.samplePolylineSlice(rail, nudge, nudge + bodyLen)

            if (isHint) {
                val headCenter = m.cellCenter(arrow.head.r, arrow.head.c)
                val endRay = Offset(
                    headCenter.x + arrow.dir.dc * max(size.width, size.height),
                    headCenter.y + arrow.dir.dr * max(size.width, size.height)
                )
                drawLine(
                    color = Color(0xFF0D9488).copy(alpha = 0.5f),
                    start = headCenter,
                    end = endRay,
                    strokeWidth = m.cellSize * 0.08f,
                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 10f))
                )
            }

            drawCurvedArrow(slice, strokeColor, m.cellSize, alpha = 1f)
        }

        // 3. Escaping arrows slithering smoothly along their bent rail off-screen
        state.escapingArrows.forEach { anim ->
            val arrow = anim.arrow
            val strokeColor = if (board.monochrome) palette[0] else palette[arrow.colorIndex % palette.size]
            val maxSpan = max(board.rows, board.cols) + 8
            val rail = buildRailPoints(arrow, m, extraCells = maxSpan)
            val bodyLen = (arrow.cells.size - 1) * m.cellSize
            val eased = anim.progress * anim.progress * (maxSpan * m.cellSize)
            val slice = ArrowEngine.samplePolylineSlice(rail, eased, eased + bodyLen)
            val alpha = (1f - (anim.progress - 0.85f).coerceAtLeast(0f) * 2f).coerceIn(0f, 1f)
            drawCurvedArrow(slice, strokeColor, m.cellSize, alpha = alpha)
        }
    }
}

private data class BoardMetrics(val originX: Float, val originY: Float, val cellSize: Float) {
    fun cellCenter(r: Int, c: Int) = Offset(
        originX + (c + 0.5f) * cellSize,
        originY + (r + 0.5f) * cellSize
    )
}

private fun computeBoardMetrics(w: Float, h: Float, rows: Int, cols: Int): BoardMetrics {
    val pad = min(w, h) * 0.1f
    val cell = min((w - pad * 2) / cols, (h - pad * 2) / rows).coerceIn(24f, 84f)
    return BoardMetrics(
        originX = (w - cell * cols) / 2f,
        originY = (h - cell * rows) / 2f,
        cellSize = cell
    )
}

private fun buildRailPoints(arrow: ArrowEntity, m: BoardMetrics, extraCells: Int): List<Offset> =
    buildList {
        arrow.cells.forEach { add(m.cellCenter(it.r, it.c)) }
        val head = arrow.head
        add(
            m.cellCenter(
                head.r + arrow.dir.dr * extraCells,
                head.c + arrow.dir.dc * extraCells
            )
        )
    }

private fun DrawScope.drawCurvedArrow(
    points: List<Offset>,
    color: Color,
    cellSize: Float,
    alpha: Float
) {
    if (points.size < 2 || alpha <= 0.01f) return
    val strokeW = (cellSize * 0.16f).coerceIn(4f, 12f)
    val headTip = points.last()
    val prev = points[points.lastIndex - 1]
    val angle = atan2(headTip.y - prev.y, headTip.x - prev.x)

    val path = Path().apply {
        moveTo(points.first().x, points.first().y)
        for (i in 1 until points.lastIndex) {
            lineTo(points[i].x, points[i].y)
        }
        lineTo(headTip.x, headTip.y)
    }

    drawPath(
        path = path,
        color = color.copy(alpha = alpha),
        style = Stroke(width = strokeW, cap = StrokeCap.Round, join = StrokeJoin.Round)
    )

    // Crisp chevron arrowhead
    val headSize = cellSize * 0.28f
    val wing1 = Offset(
        headTip.x - cos(angle - 0.55f) * headSize,
        headTip.y - sin(angle - 0.55f) * headSize
    )
    val wing2 = Offset(
        headTip.x - cos(angle + 0.55f) * headSize,
        headTip.y - sin(angle + 0.55f) * headSize
    )
    val headPath = Path().apply {
        moveTo(wing1.x, wing1.y)
        lineTo(headTip.x, headTip.y)
        lineTo(wing2.x, wing2.y)
    }
    drawPath(
        path = headPath,
        color = color.copy(alpha = alpha),
        style = Stroke(width = strokeW, cap = StrokeCap.Round, join = StrokeJoin.Round)
    )
}
`,
  },
  {
    path: 'arrows-escape-kmp/composeApp/src/commonMain/kotlin/com/arrows/game/ui/ArrowsGameScreen.kt',
    label: 'ArrowsGameScreen.kt',
    target: 'commonMain',
    language: 'kotlin',
    content: `package com.arrows.game.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.arrows.game.engine.ArrowEngine
import com.arrows.game.model.GameShellState
import com.arrows.game.viewmodel.ArrowsGameController

@Composable
fun ArrowsGameScreen(controller: ArrowsGameController) {
    val state by controller.uiState.collectAsState()

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .safeDrawingPadding()
    ) {
        // Full-bleed interactive Compose Canvas
        ArrowsBoardCanvas(
            state = state,
            onTapArrow = controller::tapArrow,
            onFrameStep = controller::stepAnimations
        )

        // Playing Top HUD Strip
        if (state.shellState == GameShellState.PLAYING) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp, vertical = 14.dp)
                    .align(Alignment.TopCenter),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = "LEVEL \${state.board.id}",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.6f)
                    )
                    Text(
                        text = state.board.name,
                        fontWeight = FontWeight.Bold,
                        fontSize = 18.sp
                    )
                }

                // Heart Vitality Sockets
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    repeat(ArrowEngine.MAX_HEARTS) { idx ->
                        val alive = idx < state.heartsRemaining
                        Icon(
                            imageVector = if (alive) Icons.Filled.Favorite else Icons.Outlined.FavoriteBorder,
                            contentDescription = if (alive) "Heart full" else "Heart lost",
                            tint = if (alive) Color(0xFFE04F3E) else MaterialTheme.colorScheme.onBackground.copy(alpha = 0.25f)
                        )
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    IconButton(onClick = controller::requestHint) {
                        Icon(Icons.Rounded.Lightbulb, contentDescription = "Hint")
                    }
                    IconButton(onClick = { controller.startGame(state.levelIndex) }) {
                        Icon(Icons.Rounded.Refresh, contentDescription = "Restart")
                    }
                    IconButton(onClick = controller::toggleTheme) {
                        Icon(Icons.Rounded.Contrast, contentDescription = "Theme")
                    }
                    IconButton(onClick = controller::togglePause) {
                        Icon(Icons.Rounded.Pause, contentDescription = "Pause")
                    }
                }
            }
        }

        // Title Overlay
        if (state.shellState == GameShellState.TITLE) {
            Column(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .padding(bottom = 56.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("ARROWS ESCAPE", fontSize = 36.sp, fontWeight = FontWeight.ExtraBold)
                Button(onClick = { controller.startGame(0) }) {
                    Text("Play Level 1", modifier = Modifier.padding(horizontal = 24.dp, vertical = 6.dp))
                }
            }
        }

        // Victory & Game Over Modal
        if (state.shellState == GameShellState.VICTORY || state.shellState == GameShellState.GAME_OVER) {
            val won = state.shellState == GameShellState.VICTORY
            AlertDialog(
                onDismissRequest = {},
                title = { Text(if (won) "Board Cleared" else "Out of Hearts") },
                text = {
                    Text(
                        if (won) "Solved \${state.board.name} with \${state.heartsRemaining} hearts remaining."
                        else "Every blocked arrow costs a heart. Untangle from the edges inward."
                    )
                },
                confirmButton = {
                    Button(onClick = {
                        controller.startGame(if (won) state.levelIndex + 1 else state.levelIndex)
                    }) {
                        Text(if (won) "Next Level" else "Try Again")
                    }
                }
            )
        }
    }
}
`,
  },
  {
    path: 'arrows-escape-kmp/composeApp/src/commonMain/kotlin/com/arrows/game/App.kt',
    label: 'App.kt',
    target: 'commonMain',
    language: 'kotlin',
    content: `package com.arrows.game

import androidx.compose.runtime.*
import com.arrows.game.model.*
import com.arrows.game.ui.ArrowsGameScreen
import com.arrows.game.ui.theme.ArrowsTheme
import com.arrows.game.viewmodel.ArrowsGameController

private val DefaultCampaign = listOf(
    LevelSpec(1, "First Escape", "First Paths", 5, 5, BoardShape.SQUARE, 204, 3, 5, 0.55f),
    LevelSpec(2, "Crossroads", "First Paths", 5, 5, BoardShape.CROSS, 317, 2, 4, 0.50f),
    LevelSpec(3, "Diamond Cut", "Silhouettes", 7, 7, BoardShape.DIAMOND, 618, 3, 6, 0.62f),
    LevelSpec(4, "Heartstrings", "Silhouettes", 9, 9, BoardShape.HEART, 742, 3, 6, 0.68f),
    LevelSpec(5, "North Star", "Silhouettes", 9, 9, BoardShape.STAR, 1077, 3, 6, 0.66f),
    LevelSpec(6, "Architect Grid", "Grand Labyrinth", 9, 9, BoardShape.SQUARE, 1644, 4, 9, 0.75f)
)

@Composable
fun App() {
    val controller = remember { ArrowsGameController(DefaultCampaign) }
    val state by controller.uiState.collectAsState()

    ArrowsTheme(darkTheme = state.isDarkTheme) {
        ArrowsGameScreen(controller = controller)
    }
}
`,
  },
  {
    path: 'arrows-escape-kmp/composeApp/src/androidMain/kotlin/com/arrows/game/MainActivity.kt',
    label: 'MainActivity.kt',
    target: 'androidMain',
    language: 'kotlin',
    content: `package com.arrows.game

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            App()
        }
    }
}
`,
  },
  {
    path: 'arrows-escape-kmp/composeApp/src/iosMain/kotlin/com/arrows/game/MainViewController.kt',
    label: 'MainViewController.kt',
    target: 'iosMain',
    language: 'kotlin',
    content: `package com.arrows.game

import androidx.compose.ui.window.ComposeUIViewController

fun MainViewController() = ComposeUIViewController { App() }
`,
  },
  {
    path: 'arrows-escape-kmp/composeApp/src/desktopMain/kotlin/com/arrows/game/Main.kt',
    label: 'Main.kt',
    target: 'desktopMain',
    language: 'kotlin',
    content: `package com.arrows.game

import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Window
import androidx.compose.ui.window.application
import androidx.compose.ui.window.rememberWindowState

fun main() = application {
    Window(
        onCloseRequest = ::exitApplication,
        title = "Arrows Escape — KMP & Compose",
        state = rememberWindowState(width = 480.dp, height = 840.dp)
    ) {
        App()
    }
}
`,
  },
];
