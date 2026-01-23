/**
 * Chart color palettes for use with ECharts and other visualization libraries.
 * Colors are defined as HSL values that match the CSS custom properties in index.css.
 */

/**
 * Convert HSL values to a CSS hsl() string
 */
function hsl(h: number, s: number, l: number): string {
  return `hsl(${h}, ${s}%, ${l}%)`;
}

/**
 * Standard chart color palette (12 colors)
 * Designed for general data visualization with good distinction between series.
 */
export const CHART_COLORS = {
  light: [
    hsl(220, 70, 50), // Blue
    hsl(160, 60, 45), // Teal
    hsl(30, 80, 55), // Orange
    hsl(280, 65, 60), // Purple
    hsl(340, 75, 55), // Pink
    hsl(200, 75, 45), // Cyan
    hsl(90, 60, 40), // Green
    hsl(15, 85, 55), // Red-Orange
    hsl(250, 60, 55), // Indigo
    hsl(180, 55, 40), // Dark Cyan
    hsl(45, 90, 50), // Yellow
    hsl(310, 70, 50), // Magenta
  ],
  dark: [
    hsl(220, 70, 60),
    hsl(160, 60, 55),
    hsl(30, 80, 60),
    hsl(280, 65, 65),
    hsl(340, 75, 60),
    hsl(200, 75, 55),
    hsl(90, 60, 50),
    hsl(15, 85, 60),
    hsl(250, 60, 65),
    hsl(180, 55, 50),
    hsl(45, 90, 55),
    hsl(310, 70, 60),
  ],
} as const;

/**
 * Colorblind-friendly chart palette (8 colors)
 * Safe for deuteranopia and protanopia (red-green color blindness).
 * Uses blue, orange, and yellow as primary distinguishing colors.
 */
export const CHART_COLORS_COLORBLIND = {
  light: [
    hsl(220, 80, 50), // Blue
    hsl(45, 100, 50), // Yellow/Gold
    hsl(200, 100, 35), // Dark Cyan
    hsl(30, 100, 40), // Brown/Orange
    hsl(260, 60, 55), // Purple
    hsl(180, 100, 30), // Dark Teal
    hsl(0, 0, 40), // Gray
    hsl(60, 100, 45), // Lime
  ],
  dark: [
    hsl(220, 80, 60),
    hsl(45, 100, 55),
    hsl(200, 100, 45),
    hsl(30, 100, 50),
    hsl(260, 60, 65),
    hsl(180, 100, 40),
    hsl(0, 0, 60),
    hsl(60, 100, 55),
  ],
} as const;

/**
 * Semantic colors for status indicators in charts
 */
export const CHART_SEMANTIC_COLORS = {
  light: {
    success: hsl(142, 76, 36),
    warning: hsl(38, 92, 50),
    error: hsl(0, 84, 60),
    info: hsl(199, 89, 48),
  },
  dark: {
    success: hsl(142, 70, 45),
    warning: hsl(38, 92, 55),
    error: hsl(0, 63, 31),
    info: hsl(199, 89, 55),
  },
} as const;

/**
 * Get chart colors for the current theme
 */
export function getChartColors(isDark: boolean, colorblindMode = false): string[] {
  if (colorblindMode) {
    return isDark ? [...CHART_COLORS_COLORBLIND.dark] : [...CHART_COLORS_COLORBLIND.light];
  }
  return isDark ? [...CHART_COLORS.dark] : [...CHART_COLORS.light];
}

/**
 * Get semantic colors for the current theme
 */
export function getSemanticColors(
  isDark: boolean
): Record<'success' | 'warning' | 'error' | 'info', string> {
  return isDark ? { ...CHART_SEMANTIC_COLORS.dark } : { ...CHART_SEMANTIC_COLORS.light };
}

/**
 * Default export for convenient access
 */
export default {
  standard: CHART_COLORS,
  colorblind: CHART_COLORS_COLORBLIND,
  semantic: CHART_SEMANTIC_COLORS,
  getChartColors,
  getSemanticColors,
};
