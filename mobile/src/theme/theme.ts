import Storage from 'expo-sqlite/kv-store';
import { useColorScheme } from 'react-native';
import { createStore } from '../lib/store';

/** Plum for the brand. Teal always means working, and amber always means a break. */
const light = {
  background: '#F6F3F8',
  surface: '#FFFFFF',
  sunken: '#EAE4EE',
  border: '#E0D8E6',
  text: '#2A1538',
  muted: '#6B5A78',
  brand: '#3A1D4D',
  onBrand: '#FFFFFF',
  link: '#7A3FA0',
  work: '#0B7A68',
  workSoft: '#D8F1EB',
  onWork: '#FFFFFF',
  pause: '#A85B00',
  pauseSoft: '#FDEBD0',
  onPause: '#FFFFFF',
  alert: '#B4233C',
  alertSoft: '#FBE3E7',
};

export type Colors = typeof light;
export type ThemePreference = 'system' | 'light' | 'dark';

const dark: Colors = {
  background: '#17101D',
  surface: '#231A2B',
  sunken: '#33273D',
  border: '#3D3048',
  text: '#F6F1FA',
  muted: '#B5A5C1',
  brand: '#D9B8F0',
  onBrand: '#2A1538',
  link: '#D9B8F0',
  work: '#5FD6BF',
  workSoft: '#143D37',
  onWork: '#0C2B26',
  pause: '#FFB861',
  pauseSoft: '#46310F',
  onPause: '#3A2300',
  alert: '#FFA3B1',
  alertSoft: '#4A1F2A',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 6, md: 10, lg: 20, full: 999 } as const;
export const fonts = {
  regular: 'IBMPlexSans_400Regular',
  medium: 'IBMPlexSans_500Medium',
  semibold: 'IBMPlexSans_600SemiBold',
  bold: 'IBMPlexSans_700Bold',
} as const;

const KEY = 'theme';
const saved = Storage.getItemSync(KEY);
const preference = createStore<ThemePreference>(
  saved === 'light' || saved === 'dark' ? saved : 'system',
);

export function setThemePreference(value: ThemePreference): void {
  Storage.setItemSync(KEY, value);
  preference.set(value);
}

export function useTheme() {
  const system = useColorScheme();
  const chosen = preference.useValue();
  const isDark = (chosen === 'system' ? system : chosen) === 'dark';
  return { colors: isDark ? dark : light, isDark, preference: chosen };
}
