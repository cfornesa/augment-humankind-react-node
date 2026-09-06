export type ThemePreference = 'system' | 'light' | 'dark';

export const themePreferenceStorageKey = 'augment-humankind.theme-preference';

export function isThemePreference(value: string | null): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function readStoredThemePreference(storage: Pick<Storage, 'getItem'> | null | undefined): ThemePreference | null {
  try {
    const value = storage?.getItem(themePreferenceStorageKey) || null;
    return isThemePreference(value) ? value : null;
  } catch {
    return null;
  }
}

export function writeStoredThemePreference(storage: Pick<Storage, 'setItem'> | null | undefined, preference: ThemePreference): void {
  try {
    storage?.setItem(themePreferenceStorageKey, preference);
  } catch {
    // Private browsing and blocked storage should not break theme selection.
  }
}

export function effectiveThemeMode(preference: ThemePreference, prefersDark: boolean): 'light' | 'dark' {
  return preference === 'system' ? (prefersDark ? 'dark' : 'light') : preference;
}
