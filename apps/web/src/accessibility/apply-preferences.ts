import { buildThemeCssVariables } from '@parenting-tools/design-tokens';
import type { AccessibilityPreferences } from '@parenting-tools/domain';

/**
 * Writes the preferences on the root element, so that `rem` units scale and
 * portals (modals, drawers) inherit the theme. The CSS reacting to the `data-*`
 * attributes lives in `app/globals.css`.
 */
export function applyPreferencesToElement(
  element: HTMLElement,
  preferences: AccessibilityPreferences,
): void {
  for (const [name, value] of Object.entries(buildThemeCssVariables(preferences))) {
    element.style.setProperty(name, value);
  }
  // A percentage keeps the font size chosen in the browser or OS as the base.
  element.style.fontSize = `${Math.round(preferences.fontScale * 100)}%`;
  element.style.colorScheme = preferences.theme;

  element.dataset.theme = preferences.theme;
  element.dataset.contrast = preferences.highContrast ? 'high' : 'standard';
  element.dataset.font = preferences.dyslexiaFont ? 'dyslexia' : 'standard';
  element.dataset.mode = preferences.simpleMode ? 'simple' : 'standard';
  element.dataset.motion = preferences.reducedMotion ? 'reduced' : 'standard';
  element.dataset.sound = preferences.soundEnabled ? 'on' : 'off';
}
