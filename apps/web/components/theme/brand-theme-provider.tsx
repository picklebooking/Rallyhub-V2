"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react"

type BrandThemeId =
  | "amber"
  | "blue"
  | "emerald"
  | "rose"
  | "violet"
  | "cyan"
  | "lime"
  | "fuchsia"
  | "orange"
  | "indigo"
  | "electric"
type ThemeMode = "light" | "dark"
type AppearanceScaleId = "none" | "xs" | "lg"
type AppearanceRadiusId = "none" | "sm" | "md" | "lg" | "xl"
type ContentLayoutId = "full" | "contained"
type SidebarModeId = "default" | "icon"

type AppearanceOption<TValue extends string> = {
  value: TValue
  label: string
}

type AppearancePreferences = {
  colorMode: ThemeMode
  scale: AppearanceScaleId
  radius: AppearanceRadiusId
  contentLayout: ContentLayoutId
  sidebarMode: SidebarModeId
}

type BrandThemeTokens = {
  primary: string
  primaryForeground: string
  ring: string
  sidebarPrimary: string
  sidebarPrimaryForeground: string
}

type ThemeModeTokens = Record<string, string>

type BrandThemePreset = {
  id: BrandThemeId
  label: string
  swatch: string
  tokens: { light: BrandThemeTokens; dark?: BrandThemeTokens }
}

type BrandThemeContextValue = {
  activeTheme: BrandThemePreset
  presets: BrandThemePreset[]
  setBrandTheme: (themeId: BrandThemeId) => void
  appearance: AppearancePreferences
  setAppearancePreference: <TKey extends keyof AppearancePreferences>(
    key: TKey,
    value: AppearancePreferences[TKey]
  ) => void
  resetAppearance: () => void
  scaleOptions: AppearanceOption<AppearanceScaleId>[]
  radiusOptions: AppearanceOption<AppearanceRadiusId>[]
  contentLayoutOptions: AppearanceOption<ContentLayoutId>[]
  sidebarModeOptions: AppearanceOption<SidebarModeId>[]
}

const BRAND_THEME_STORAGE_KEY = "rallyhub-brand-theme"
const BRAND_THEME_CHANGE_EVENT = "rallyhub-brand-theme-change"
const APPEARANCE_STORAGE_KEY = "rallyhub-appearance-preferences"
const APPEARANCE_CHANGE_EVENT = "rallyhub-appearance-change"
const SITE_THEME_CHANGE_EVENT = "rallyhub-site-theme-change"

const brandThemePresets: BrandThemePreset[] = [
  {
    id: "amber",
    label: "Amber",
    swatch: "oklch(0.78 0.185 82)",
    tokens: {
      light: {
        primary: "oklch(0.78 0.185 82)",
        primaryForeground: "oklch(0.99 0 0)",
        ring: "oklch(0.62 0.11 82)",
        sidebarPrimary: "oklch(0.64 0.15 76)",
        sidebarPrimaryForeground: "oklch(0.99 0.02 95)",
      },
    },
  },
  {
    id: "blue",
    label: "Blue",
    swatch: "oklch(0.55 0.2 255)",
    tokens: {
      light: {
        primary: "oklch(0.55 0.2 255)",
        primaryForeground: "oklch(0.99 0 0)",
        ring: "oklch(0.58 0.16 255)",
        sidebarPrimary: "oklch(0.5 0.18 255)",
        sidebarPrimaryForeground: "oklch(0.99 0 0)",
      },
    },
  },
  {
    id: "emerald",
    label: "Emerald",
    swatch: "oklch(0.58 0.17 155)",
    tokens: {
      light: {
        primary: "oklch(0.58 0.17 155)",
        primaryForeground: "oklch(0.99 0 0)",
        ring: "oklch(0.6 0.12 155)",
        sidebarPrimary: "oklch(0.5 0.14 155)",
        sidebarPrimaryForeground: "oklch(0.99 0 0)",
      },
    },
  },
  {
    id: "rose",
    label: "Rose",
    swatch: "oklch(0.58 0.22 18)",
    tokens: {
      light: {
        primary: "oklch(0.58 0.22 18)",
        primaryForeground: "oklch(0.99 0 0)",
        ring: "oklch(0.6 0.15 18)",
        sidebarPrimary: "oklch(0.52 0.18 18)",
        sidebarPrimaryForeground: "oklch(0.99 0 0)",
      },
    },
  },
  {
    id: "violet",
    label: "Violet",
    swatch: "oklch(0.56 0.22 300)",
    tokens: {
      light: {
        primary: "oklch(0.56 0.22 300)",
        primaryForeground: "oklch(0.99 0 0)",
        ring: "oklch(0.6 0.15 300)",
        sidebarPrimary: "oklch(0.5 0.18 300)",
        sidebarPrimaryForeground: "oklch(0.99 0 0)",
      },
    },
  },
  {
    id: "cyan",
    label: "Neon Cyan",
    swatch: "oklch(0.72 0.18 205)",
    tokens: {
      light: {
        primary: "oklch(0.56 0.16 210)",
        primaryForeground: "oklch(0.99 0 0)",
        ring: "oklch(0.62 0.12 210)",
        sidebarPrimary: "oklch(0.5 0.14 210)",
        sidebarPrimaryForeground: "oklch(0.99 0 0)",
      },
    },
  },
  {
    id: "lime",
    label: "Neon Lime",
    swatch: "oklch(0.86 0.22 132)",
    tokens: {
      light: {
        primary: "oklch(0.55 0.17 135)",
        primaryForeground: "oklch(0.99 0 0)",
        ring: "oklch(0.62 0.13 135)",
        sidebarPrimary: "oklch(0.48 0.14 135)",
        sidebarPrimaryForeground: "oklch(0.99 0 0)",
      },
    },
  },
  {
    id: "fuchsia",
    label: "Neon Pink",
    swatch: "oklch(0.7 0.26 340)",
    tokens: {
      light: {
        primary: "oklch(0.58 0.23 340)",
        primaryForeground: "oklch(0.99 0 0)",
        ring: "oklch(0.62 0.16 340)",
        sidebarPrimary: "oklch(0.52 0.2 340)",
        sidebarPrimaryForeground: "oklch(0.99 0 0)",
      },
    },
  },
  {
    id: "orange",
    label: "Signal Orange",
    swatch: "oklch(0.7 0.2 45)",
    tokens: {
      light: {
        primary: "oklch(0.6 0.18 45)",
        primaryForeground: "oklch(0.99 0 0)",
        ring: "oklch(0.62 0.13 45)",
        sidebarPrimary: "oklch(0.54 0.16 45)",
        sidebarPrimaryForeground: "oklch(0.99 0 0)",
      },
    },
  },
  {
    id: "indigo",
    label: "Indigo",
    swatch: "oklch(0.52 0.22 285)",
    tokens: {
      light: {
        primary: "oklch(0.52 0.22 285)",
        primaryForeground: "oklch(0.99 0 0)",
        ring: "oklch(0.58 0.15 285)",
        sidebarPrimary: "oklch(0.47 0.18 285)",
        sidebarPrimaryForeground: "oklch(0.99 0 0)",
      },
    },
  },
  {
    id: "electric",
    label: "Electric",
    swatch: "oklch(0.68 0.25 285)",
    tokens: {
      light: {
        primary: "oklch(0.57 0.24 285)",
        primaryForeground: "oklch(0.99 0 0)",
        ring: "oklch(0.62 0.17 285)",
        sidebarPrimary: "oklch(0.5 0.21 285)",
        sidebarPrimaryForeground: "oklch(0.99 0 0)",
      },
    },
  },
]

const defaultBrandTheme = brandThemePresets[0] as BrandThemePreset
const scaleOptions: AppearanceOption<AppearanceScaleId>[] = [
  { value: "none", label: "Off" },
  { value: "xs", label: "XS" },
  { value: "lg", label: "LG" },
]
const radiusOptions: AppearanceOption<AppearanceRadiusId>[] = [
  { value: "none", label: "Off" },
  { value: "sm", label: "SM" },
  { value: "md", label: "MD" },
  { value: "lg", label: "LG" },
  { value: "xl", label: "XL" },
]
const contentLayoutOptions: AppearanceOption<ContentLayoutId>[] = [
  { value: "full", label: "Full" },
  { value: "contained", label: "Centered" },
]
const sidebarModeOptions: AppearanceOption<SidebarModeId>[] = [
  { value: "default", label: "Default" },
  { value: "icon", label: "Icon" },
]
const defaultAppearancePreferences: AppearancePreferences = {
  colorMode: "light",
  scale: "none",
  radius: "md",
  contentLayout: "full",
  sidebarMode: "default",
}
const defaultAppearanceSnapshot = JSON.stringify(defaultAppearancePreferences)

const themeModeTokens: Record<ThemeMode, ThemeModeTokens> = {
  light: {
    background: "oklch(0.985 0 0)",
    foreground: "oklch(0.13 0 0)",
    card: "oklch(1 0 0)",
    "card-foreground": "oklch(0.13 0 0)",
    popover: "oklch(1 0 0)",
    "popover-foreground": "oklch(0.13 0 0)",
    secondary: "oklch(0.95 0 0)",
    "secondary-foreground": "oklch(0.2 0 0)",
    muted: "oklch(0.94 0 0)",
    "muted-foreground": "oklch(0.44 0 0)",
    accent: "oklch(0.94 0 0)",
    "accent-foreground": "oklch(0.2 0 0)",
    destructive: "oklch(0.577 0.245 27.325)",
    border: "oklch(0.88 0 0)",
    input: "oklch(0.88 0 0)",
    "app-canvas": "#e6e7e9",
    "surface-subtle": "oklch(0.965 0 0)",
    sidebar: "oklch(0.97 0 0)",
    "sidebar-foreground": "oklch(0.13 0 0)",
    "sidebar-accent": "oklch(0.94 0 0)",
    "sidebar-accent-foreground": "oklch(0.2 0 0)",
    "sidebar-border": "oklch(0.88 0 0)",
    "sidebar-ring": "oklch(0.55 0.22 264 / 40%)",
  },
  dark: {
    background: "#121417",
    foreground: "#F4F5F2",
    card: "#1E2126",
    "card-foreground": "#F4F5F2",
    popover: "#1E2126",
    "popover-foreground": "#F4F5F2",
    secondary: "#232730",
    "secondary-foreground": "#F4F5F2",
    muted: "#232730",
    "muted-foreground": "#B3B6B0",
    accent: "#232730",
    "accent-foreground": "#F4F5F2",
    destructive: "#F87171",
    border: "rgba(255, 255, 255, 0.14)",
    input: "rgba(255, 255, 255, 0.14)",
    "app-canvas": "#121417",
    "surface-subtle": "#1E2126",
    sidebar: "#121417",
    "sidebar-foreground": "#F4F5F2",
    "sidebar-accent": "#232730",
    "sidebar-accent-foreground": "#F4F5F2",
    "sidebar-border": "rgba(255, 255, 255, 0.14)",
    "sidebar-ring": "#D7F205",
  },
}

const BrandThemeContext = createContext<BrandThemeContextValue | null>(null)

function BrandThemeProvider({ children }: { children: React.ReactNode }) {
  const scopeRef = useRef<HTMLDivElement>(null)
  const brandThemeId = useSyncExternalStore(
    subscribeToBrandTheme,
    getBrandThemeSnapshot,
    getDefaultBrandThemeSnapshot
  )
  const appearanceSnapshot = useSyncExternalStore(
    subscribeToAppearance,
    getAppearanceSnapshot,
    getDefaultAppearanceSnapshot
  )
  const colorMode = useSyncExternalStore(
    subscribeToSiteTheme,
    getSiteThemeSnapshot,
    getDefaultSiteThemeSnapshot
  )
  const appearance = useMemo(
    () => ({
      ...parseAppearancePreferences(appearanceSnapshot),
      colorMode,
    }),
    [appearanceSnapshot, colorMode]
  )
  const activeTheme =
    brandThemePresets.find((preset) => preset.id === brandThemeId) ??
    defaultBrandTheme

  useEffect(() => {
    const scope = scopeRef.current

    if (!scope) {
      return
    }

    applyThemeMode(scope, appearance.colorMode)
    applyBrandTheme(
      scope,
      activeTheme.tokens[appearance.colorMode] ?? activeTheme.tokens.light
    )
  }, [activeTheme, appearance.colorMode])

  useEffect(() => {
    const scope = scopeRef.current

    if (!scope) {
      return
    }

    applyAppearancePreferences(scope, appearance)
  }, [appearance])

  const setBrandTheme = useCallback((themeId: BrandThemeId) => {
    window.localStorage.setItem(BRAND_THEME_STORAGE_KEY, themeId)
    window.dispatchEvent(new Event(BRAND_THEME_CHANGE_EVENT))
  }, [])

  const setAppearancePreference = useCallback(
    <TKey extends keyof AppearancePreferences>(
      key: TKey,
      value: AppearancePreferences[TKey]
    ) => {
      const nextPreferences = {
        ...parseAppearancePreferences(
          window.localStorage.getItem(APPEARANCE_STORAGE_KEY)
        ),
        [key]: value,
      }

      window.localStorage.setItem(
        APPEARANCE_STORAGE_KEY,
        JSON.stringify(nextPreferences)
      )
      window.dispatchEvent(new Event(APPEARANCE_CHANGE_EVENT))
    },
    []
  )

  const resetAppearance = useCallback(() => {
    window.localStorage.removeItem(BRAND_THEME_STORAGE_KEY)
    window.localStorage.removeItem(APPEARANCE_STORAGE_KEY)
    window.dispatchEvent(new Event(BRAND_THEME_CHANGE_EVENT))
    window.dispatchEvent(new Event(APPEARANCE_CHANGE_EVENT))
  }, [])

  const contextValue = useMemo<BrandThemeContextValue>(
    () => ({
      activeTheme,
      presets: brandThemePresets,
      setBrandTheme,
      appearance,
      setAppearancePreference,
      resetAppearance,
      scaleOptions,
      radiusOptions,
      contentLayoutOptions,
      sidebarModeOptions,
    }),
    [
      activeTheme,
      appearance,
      resetAppearance,
      setAppearancePreference,
      setBrandTheme,
    ]
  )

  return (
    <BrandThemeContext.Provider value={contextValue}>
      <div
        ref={scopeRef}
        data-dashboard-theme-scope
        data-color-mode={appearance.colorMode}
      >
        {children}
      </div>
    </BrandThemeContext.Provider>
  )
}

function useBrandTheme() {
  const context = useContext(BrandThemeContext)

  if (!context) {
    throw new Error("useBrandTheme must be used within BrandThemeProvider")
  }

  return context
}

function applyThemeMode(target: HTMLElement, mode: ThemeMode) {
  Object.entries(themeModeTokens[mode]).forEach(([token, value]) => {
    target.style.setProperty(`--${token}`, value)
  })
}

function applyBrandTheme(target: HTMLElement, tokens: BrandThemeTokens) {
  target.style.setProperty("--primary", tokens.primary)
  target.style.setProperty("--primary-foreground", tokens.primaryForeground)
  target.style.setProperty("--ring", tokens.ring)
  target.style.setProperty("--sidebar-primary", tokens.sidebarPrimary)
  target.style.setProperty(
    "--sidebar-primary-foreground",
    tokens.sidebarPrimaryForeground
  )
}

function getRadiusValue(radius: AppearanceRadiusId) {
  const values: Record<AppearanceRadiusId, string> = {
    none: "0rem",
    sm: "0.3rem",
    md: "0.5rem",
    lg: "0.8rem",
    xl: "1rem",
  }

  return values[radius]
}

function applyAppearancePreferences(
  target: HTMLElement,
  preferences: AppearancePreferences
) {
  target.style.setProperty("--radius", getRadiusValue(preferences.radius))
  target.dataset.uiScale = preferences.scale
  target.dataset.contentLayout = preferences.contentLayout
  target.dataset.sidebarMode = preferences.sidebarMode
}

function isBrandThemeId(value: string | null): value is BrandThemeId {
  return brandThemePresets.some((preset) => preset.id === value)
}

function isAppearanceScaleId(value: unknown): value is AppearanceScaleId {
  return value === "none" || value === "xs" || value === "lg"
}

function isAppearanceRadiusId(value: unknown): value is AppearanceRadiusId {
  return (
    value === "none" ||
    value === "sm" ||
    value === "md" ||
    value === "lg" ||
    value === "xl"
  )
}

function isContentLayoutId(value: unknown): value is ContentLayoutId {
  return value === "full" || value === "contained"
}

function isSidebarModeId(value: unknown): value is SidebarModeId {
  return value === "default" || value === "icon"
}

function parseAppearancePreferences(
  value: string | null
): AppearancePreferences {
  if (!value) {
    return defaultAppearancePreferences
  }

  try {
    const parsed = JSON.parse(value) as Partial<AppearancePreferences>

    return {
      colorMode: isThemeMode(parsed.colorMode)
        ? parsed.colorMode
        : defaultAppearancePreferences.colorMode,
      scale: isAppearanceScaleId(parsed.scale)
        ? parsed.scale
        : defaultAppearancePreferences.scale,
      radius: isAppearanceRadiusId(parsed.radius)
        ? parsed.radius
        : defaultAppearancePreferences.radius,
      contentLayout: isContentLayoutId(parsed.contentLayout)
        ? parsed.contentLayout
        : defaultAppearancePreferences.contentLayout,
      sidebarMode: isSidebarModeId(parsed.sidebarMode)
        ? parsed.sidebarMode
        : defaultAppearancePreferences.sidebarMode,
    }
  } catch {
    return defaultAppearancePreferences
  }
}

function isThemeMode(value: unknown): value is ThemeMode {
  return value === "light" || value === "dark"
}

function subscribeToBrandTheme(onStoreChange: () => void) {
  window.addEventListener(BRAND_THEME_CHANGE_EVENT, onStoreChange)
  window.addEventListener("storage", onStoreChange)

  return () => {
    window.removeEventListener(BRAND_THEME_CHANGE_EVENT, onStoreChange)
    window.removeEventListener("storage", onStoreChange)
  }
}

function subscribeToAppearance(onStoreChange: () => void) {
  window.addEventListener(APPEARANCE_CHANGE_EVENT, onStoreChange)
  window.addEventListener("storage", onStoreChange)

  return () => {
    window.removeEventListener(APPEARANCE_CHANGE_EVENT, onStoreChange)
    window.removeEventListener("storage", onStoreChange)
  }
}

function subscribeToSiteTheme(onStoreChange: () => void) {
  window.addEventListener(SITE_THEME_CHANGE_EVENT, onStoreChange)
  window.addEventListener("storage", onStoreChange)
  return () => {
    window.removeEventListener(SITE_THEME_CHANGE_EVENT, onStoreChange)
    window.removeEventListener("storage", onStoreChange)
  }
}

function getSiteThemeSnapshot(): ThemeMode {
  return document.documentElement.classList.contains("dark") ? "dark" : "light"
}

function getDefaultSiteThemeSnapshot(): ThemeMode {
  return "light"
}

function getBrandThemeSnapshot(): BrandThemeId {
  const storedTheme = window.localStorage.getItem(BRAND_THEME_STORAGE_KEY)

  return isBrandThemeId(storedTheme) ? storedTheme : defaultBrandTheme.id
}

function getDefaultBrandThemeSnapshot(): BrandThemeId {
  return defaultBrandTheme.id
}

function getAppearanceSnapshot(): string {
  return (
    window.localStorage.getItem(APPEARANCE_STORAGE_KEY) ??
    defaultAppearanceSnapshot
  )
}

function getDefaultAppearanceSnapshot(): string {
  return defaultAppearanceSnapshot
}

export { BrandThemeProvider, useBrandTheme }
export type { SidebarModeId }
