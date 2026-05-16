import React, { createContext, useContext, useState, useEffect } from "react";
import { storage } from "./storage";

// ─── LUXURY DARK PALETTE ──────────────────────────────────────────────────
// Near-black background, minimal green, surgical accent usage
export const darkColors = {
  accent: "#6FCFA0",           // mint green — used sparingly
  accentDim: "rgba(111,207,160,0.12)",
  accentGlow: "rgba(111,207,160,0.06)",
  accentDark: "#4EBD87",
  bg: "#0B0F0C",               // near-black with slight green tint
  surface: "#121713",          // card surface
  surface2: "#171C18",         // subtle elevation
  surface3: "#1E2420",         // input / inner elements
  surfaceGlass: "rgba(23,28,24,0.85)", // glassmorphism
  charcoal: "#22281F",
  text1: "#EDEFEB",            // near-white primary
  text2: "#9BA89C",            // secondary
  text3: "#5A6B5C",            // muted
  textMuted: "#5A6B5C",
  border: "rgba(111,207,160,0.08)",
  borderSubtle: "rgba(255,255,255,0.05)",
  borderLight: "rgba(255,255,255,0.04)",
  positive: "#6FCFA0",
  negative: "#E07070",
  warning: "#D4A84B",
  // special
  heroGradientStart: "#111812",
  heroGradientEnd: "#0B0F0C",
};

export const lightColors = {
  accent: "#3D9B6A",
  accentDim: "rgba(61,155,106,0.10)",
  accentGlow: "rgba(61,155,106,0.04)",
  accentDark: "#2D7A52",
  bg: "#F4F6F4",
  surface: "#FFFFFF",
  surface2: "#F0F4F1",
  surface3: "#E8EDE9",
  surfaceGlass: "rgba(255,255,255,0.85)",
  charcoal: "#2A2C28",
  text1: "#0F1A11",
  text2: "#4A5C4C",
  text3: "#8A9E8B",
  textMuted: "#8A9E8B",
  border: "rgba(61,155,106,0.12)",
  borderSubtle: "rgba(0,0,0,0.06)",
  borderLight: "rgba(0,0,0,0.05)",
  positive: "#3D9B6A",
  negative: "#C04040",
  warning: "#A07020",
  heroGradientStart: "#F8FBF8",
  heroGradientEnd: "#F4F6F4",
};

export type ColorScheme = "dark" | "light";
export type Colors = typeof darkColors;

// Static default for StyleSheet.create() outside components
export const colors = darkColors;

type ThemeContextType = {
  scheme: ColorScheme;
  colors: Colors;
  toggle: () => void;
  setScheme: (s: ColorScheme) => void;
};

const ThemeContext = createContext<ThemeContextType>({
  scheme: "dark",
  colors: darkColors,
  toggle: () => {},
  setScheme: () => {},
});

const THEME_KEY = "penny_theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [scheme, setSchemeState] = useState<ColorScheme>("dark");

  useEffect(() => {
    storage.get(THEME_KEY).then((saved) => {
      if (saved === "light" || saved === "dark") setSchemeState(saved);
    });
  }, []);

  const setScheme = (s: ColorScheme) => {
    setSchemeState(s);
    storage.set(THEME_KEY, s);
  };

  const toggle = () => {
    const next: ColorScheme = scheme === "dark" ? "light" : "dark";
    setScheme(next);
  };

  const themeColors = scheme === "dark" ? darkColors : lightColors;

  return React.createElement(
    ThemeContext.Provider,
    { value: { scheme, colors: themeColors, toggle, setScheme } },
    children
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function useThemeColors() {
  return useContext(ThemeContext).colors;
}

export const fonts = {
  regular: undefined,
  weight: {
    light: "300" as const,
    regular: "400" as const,
    medium: "500" as const,
    semibold: "600" as const,
    bold: "700" as const,
    black: "800" as const,
  },
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 28,
  full: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};
