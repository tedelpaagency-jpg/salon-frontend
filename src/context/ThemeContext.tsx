import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export interface PlatformTheme {
  id: string;
  name: string;
  description: string;
  bgPage: string;
  bgGradient: string;
  surface: string;
  surfaceSoft: string;
  border: string;
  primary: string;
  primaryDark: string;
  primaryDeep: string;
  primaryLight: string;
  text: string;
  textMuted: string;
}

export const PLATFORM_THEMES: PlatformTheme[] = [
  {
    id: 'rosa-pastel',
    name: 'Rosa Pastel',
    description: 'Delicado, femenino y luminoso. Ideal para salones y estudios de belleza.',
    bgPage: '#fdf6f9',
    bgGradient: 'linear-gradient(135deg, #fde2ee 0%, #f9c6dc 45%, #f4a8c7 100%)',
    surface: '#ffffff',
    surfaceSoft: '#fdf2f7',
    border: '#f3d4e2',
    primary: '#d86b95',
    primaryDark: '#b84a76',
    primaryDeep: '#6b1d3e',
    primaryLight: '#fde2ee',
    text: '#2a1820',
    textMuted: '#7c5667',
  },
  {
    id: 'verde-salvia',
    name: 'Verde Salvia',
    description: 'Botánico y sereno, inspirado en spa y bienestar natural.',
    bgPage: '#f4f8f5',
    bgGradient: 'linear-gradient(135deg, #dfece4 0%, #bfd8c9 50%, #98bfa8 100%)',
    surface: '#ffffff',
    surfaceSoft: '#eef5f0',
    border: '#d4e4da',
    primary: '#2d5a43',
    primaryDark: '#214432',
    primaryDeep: '#162e22',
    primaryLight: '#dfece4',
    text: '#13231b',
    textMuted: '#526d5f',
  },
  {
    id: 'lavanda-suave',
    name: 'Lavanda Suave',
    description: 'Elegancia moderna con matices lilas y violeta suave.',
    bgPage: '#f8f6fc',
    bgGradient: 'linear-gradient(135deg, #ece6f9 0%, #d8ccf4 50%, #c1aee9 100%)',
    surface: '#ffffff',
    surfaceSoft: '#f3effb',
    border: '#e0d6f4',
    primary: '#7c5cc4',
    primaryDark: '#6142a8',
    primaryDeep: '#3b2470',
    primaryLight: '#ece6f9',
    text: '#1f1730',
    textMuted: '#665a80',
  },
  {
    id: 'durazno-editorial',
    name: 'Durazno Editorial',
    description: 'Cálido y acogedor con tonos terracota y melocotón.',
    bgPage: '#fdf7f4',
    bgGradient: 'linear-gradient(135deg, #fde8dc 0%, #fad0ba 50%, #f4b393 100%)',
    surface: '#ffffff',
    surfaceSoft: '#fef2eb',
    border: '#f6d8c8',
    primary: '#d97757',
    primaryDark: '#b85a3c',
    primaryDeep: '#6e2c18',
    primaryLight: '#fde8dc',
    text: '#291a14',
    textMuted: '#7d5c4e',
  },
  {
    id: 'azul-cielo',
    name: 'Azul Cielo',
    description: 'Fresco, limpio y minimalista con acentos azul pastel.',
    bgPage: '#f4f9fd',
    bgGradient: 'linear-gradient(135deg, #e0f0fc 0%, #c1e0f8 50%, #98cbf2 100%)',
    surface: '#ffffff',
    surfaceSoft: '#edf6fc',
    border: '#cfe4f5',
    primary: '#3b82c4',
    primaryDark: '#29659e',
    primaryDeep: '#163b61',
    primaryLight: '#e0f0fc',
    text: '#142230',
    textMuted: '#536c84',
  },
  {
    id: 'champagne-noir',
    name: 'Champagne & Noir',
    description: 'Sofisticación editorial de alto contraste en arena y negro.',
    bgPage: '#faf8f5',
    bgGradient: 'linear-gradient(135deg, #f3ede4 0%, #e5dac8 50%, #d4c2a7 100%)',
    surface: '#ffffff',
    surfaceSoft: '#f6f1ea',
    border: '#e6dccd',
    primary: '#1f1d1a',
    primaryDark: '#11100e',
    primaryDeep: '#0a0908',
    primaryLight: '#efe8dc',
    text: '#1c1917',
    textMuted: '#6b645c',
  },
];

const STORAGE_KEY = 'salon_platform_theme';

interface ThemeContextValue {
  theme: PlatformTheme;
  themes: PlatformTheme[];
  setThemeId: (id: string) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: PLATFORM_THEMES[0],
  themes: PLATFORM_THEMES,
  setThemeId: () => {},
});

function applyCssVariables(t: PlatformTheme) {
  const root = document.documentElement.style;
  root.setProperty('--theme-bg', t.bgPage);
  root.setProperty('--theme-gradient', t.bgGradient);
  root.setProperty('--theme-surface', t.surface);
  root.setProperty('--theme-surface-soft', t.surfaceSoft);
  root.setProperty('--theme-border', t.border);
  root.setProperty('--theme-primary', t.primary);
  root.setProperty('--theme-primary-dark', t.primaryDark);
  root.setProperty('--theme-primary-deep', t.primaryDeep);
  root.setProperty('--theme-primary-light', t.primaryLight);
  root.setProperty('--theme-text', t.text);
  root.setProperty('--theme-text-muted', t.textMuted);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeIdState] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || 'rosa-pastel';
    } catch {
      return 'rosa-pastel';
    }
  });

  const theme = PLATFORM_THEMES.find((t) => t.id === themeId) || PLATFORM_THEMES[0];

  useEffect(() => {
    applyCssVariables(theme);
  }, [theme]);

  const setThemeId = (id: string) => {
    setThemeIdState(id);
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, themes: PLATFORM_THEMES, setThemeId }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
