import { useColorScheme } from 'react-native';

const LightColors = {
  primary: '#2ecc71',
  primaryDark: '#27ae60',
  background: '#f0f2f5',
  cardBackground: '#ffffff',
  text: '#2c3e50',
  textLight: '#95a5a6',
  border: '#eee',
  error: '#e74c3c',
  success: '#2ecc71',
  lightGreen: '#f1f8e9',
  paleGreen: '#e8f5e9',
  inputBackground: '#f8f9fa',
  itemBorder: '#f0f0f0',
  logoutBackground: '#f8f9fa',
  quantityBorder: '#ddd',
};

const DarkColors = {
  primary: '#2ecc71',
  primaryDark: '#27ae60',
  background: '#121212',
  cardBackground: '#1e1e1e',
  text: '#e0e0e0',
  textLight: '#8e8e8e',
  border: '#333333',
  error: '#ff6b6b',
  success: '#2ecc71',
  lightGreen: '#1a2e1a',
  paleGreen: '#1a3a1a',
  inputBackground: '#2a2a2a',
  itemBorder: '#333333',
  logoutBackground: '#2a2a2a',
  quantityBorder: '#444444',
};

// Static export for backward compatibility - defaults to light
export const Colors = LightColors;

export type AppColors = typeof LightColors;

export function getColors(scheme: 'light' | 'dark' | null | undefined): AppColors {
  return scheme === 'dark' ? DarkColors : LightColors;
}

export function useAppColors(): AppColors {
  const scheme = useColorScheme();
  return scheme === 'dark' ? DarkColors : LightColors;
}
