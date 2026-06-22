import { createContext, useContext } from 'react';

export interface Theme {
    dark: boolean;

    // Backgrounds
    bg: string;
    bgSecondary: string;
    bgCard: string;
    bgInput: string;
    bgChip: string;

    // Borders
    border: string;
    borderLight: string;

    // Text
    text: string;
    textSecondary: string;
    textTertiary: string;
    textPlaceholder: string;

    // Brand
    accent: string;
    accentBg: string;
    green: string;
    greenBg: string;

    // Code editor
    codeBg: string;
    codeHeaderBg: string;
    codeText: string;

    // Surfaces
    surface: string;
    surfaceElevated: string;

    // Status bar style
    statusBarStyle: 'dark-content' | 'light-content';
}

export const lightTheme: Theme = {
    dark: false,
    bg: '#ffffff',
    bgSecondary: '#f8f9fa',
    bgCard: '#ffffff',
    bgInput: '#f1f3f4',
    bgChip: '#f5f5f5',
    border: '#e8e8e8',
    borderLight: '#f0f0f0',
    text: '#202124',
    textSecondary: '#555',
    textTertiary: '#888',
    textPlaceholder: '#aaa',
    accent: '#1a73e8',
    accentBg: '#E3F2FD',
    green: '#2E7D32',
    greenBg: '#E8F5E9',
    codeBg: '#1e1e1e',
    codeHeaderBg: '#2d2d2d',
    codeText: '#d4d4d4',
    surface: '#fafafa',
    surfaceElevated: '#ffffff',
    statusBarStyle: 'dark-content',
};

export const darkTheme: Theme = {
    dark: true,
    bg: '#0f0f10',
    bgSecondary: '#1a1a1d',
    bgCard: '#1e1e21',
    bgInput: '#2a2a2e',
    bgChip: '#252528',
    border: '#2c2c30',
    borderLight: '#232326',
    text: '#f0f0f2',
    textSecondary: '#c0c0c8',
    textTertiary: '#808090',
    textPlaceholder: '#505060',
    accent: '#4d9eff',
    accentBg: '#1a2d44',
    green: '#4caf50',
    greenBg: '#1a2e1b',
    codeBg: '#141416',
    codeHeaderBg: '#1e1e21',
    codeText: '#d4d4d4',
    surface: '#16161a',
    surfaceElevated: '#1e1e21',
    statusBarStyle: 'light-content',
};

// Card backgrounds  dark-mode aware
export const CARD_COLORS_LIGHT = [
    '#E8F5E9', '#E3F2FD', '#FFF9C4',
    '#FCE4EC', '#F3E5F5', '#FFF3E0',
];
export const CARD_COLORS_DARK = [
    '#1a2e1b', '#1a2d44', '#2e2a10',
    '#2e1a22', '#26182e', '#2e2318',
];

export function getCardColor(id: string | number, dark: boolean): string {
    const str = id.toString();
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const palette = dark ? CARD_COLORS_DARK : CARD_COLORS_LIGHT;
    return palette[Math.abs(hash) % palette.length];
}

export interface ThemeContextValue {
    theme: Theme;
    isDark: boolean;
    toggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextValue>({
    theme: lightTheme,
    isDark: false,
    toggleTheme: () => { },
});

export const useTheme = () => useContext(ThemeContext);