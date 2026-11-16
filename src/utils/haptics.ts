export type HapticPatternType = 'light' | 'selection' | 'success' | 'warning';

const HAPTIC_PATTERNS: Record<HapticPatternType, number | number[]> = {
  light: 10,
  selection: 16,
  success: [14, 38, 22],
  warning: [26, 36, 26],
};

/**
 * Triggers simulated haptic feedback using `navigator.vibrate` when supported.
 * Gracefully no-ops on unsupported browsers or devices.
 */
export function triggerHaptic(type: HapticPatternType = 'light'): boolean {
  try {
    if (
      typeof window !== 'undefined' &&
      typeof window.navigator !== 'undefined' &&
      typeof window.navigator.vibrate === 'function'
    ) {
      const pattern = HAPTIC_PATTERNS[type] ?? HAPTIC_PATTERNS.light;
      return window.navigator.vibrate(pattern);
    }
  } catch {
    // Ignore errors in environments that restrict navigator.vibrate
  }
  return false;
}
