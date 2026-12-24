package com.example.tanimasters.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp

private val GameMasterColorScheme = lightColorScheme(
    primary = RoyalPurple,
    onPrimary = PureWhite,
    primaryContainer = Lavender,
    onPrimaryContainer = RoyalPurpleDarkText,
    secondary = GoldenYellow,
    onSecondary = RoyalPurpleDarkText,
    secondaryContainer = GoldenSoft,
    onSecondaryContainer = GoldenDeep,
    tertiary = SkyBlue,
    onTertiary = PureWhite,
    tertiaryContainer = SkyBlueSoft,
    onTertiaryContainer = SkyBlueDeep,
    background = SoftBackground,
    onBackground = RoyalPurpleDarkText,
    surface = PureWhite,
    onSurface = RoyalPurpleDarkText,
    surfaceVariant = LavenderLight,
    onSurfaceVariant = RoyalPurpleMutedText,
    outline = LightPurple,
    outlineVariant = Lavender,
    error = HardPinkDeep,
    onError = PureWhite,
    errorContainer = HardPinkSoft,
    onErrorContainer = HardPinkDeep
)

private val GameMasterShapes = Shapes(
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(20.dp),
    large = RoundedCornerShape(28.dp),
    extraLarge = RoundedCornerShape(36.dp)
)

@Composable
fun GameMasterTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = GameMasterColorScheme,
        typography = GameMasterTypography,
        shapes = GameMasterShapes,
        content = content
    )
}
