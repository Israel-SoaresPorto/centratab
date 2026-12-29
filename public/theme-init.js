(() => {
  const CACHE_KEY = "centratab:appearance-cache";

  const BOOT_BACKGROUNDS = {
    "clean-minimal": { light: "#FFFFFF", dark: "#141414" },
    "soft-paper": { light: "#F5F0E8", dark: "#1C1810" },
    dracula: { light: "#282A36", dark: "#282A36" },
    nord: { light: "#ECEFF4", dark: "#2E3440" },
    "sage-nature": { light: "#F0F4F0", dark: "#141C15" },
    midnight: { light: "#000000", dark: "#000000" },
  };

  const FIXED_DARK_THEMES = {
    dracula: true,
    midnight: true,
  };

  const VALID_COLOR_MODES = { system: true, light: true, dark: true };
  const VALID_FONT_FAMILIES = { sans: true, serif: true, mono: true };
  const VALID_FONT_SCALES = { sm: true, md: true, lg: true };
  const VALID_DENSITIES = { compact: true, spacious: true };

  let cached = null;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        cached = parsed;
      }
    }
  } catch {
    cached = null;
  }

  const theme =
    cached &&
    typeof cached.theme === "string" &&
    cached.theme in BOOT_BACKGROUNDS
      ? cached.theme
      : "clean-minimal";
  const colorMode =
    cached &&
    typeof cached.colorMode === "string" &&
    cached.colorMode in VALID_COLOR_MODES
      ? cached.colorMode
      : "system";
  const fontFamily =
    cached &&
    typeof cached.fontFamily === "string" &&
    cached.fontFamily in VALID_FONT_FAMILIES
      ? cached.fontFamily
      : "sans";
  const fontScale =
    cached &&
    typeof cached.fontScale === "string" &&
    cached.fontScale in VALID_FONT_SCALES
      ? cached.fontScale
      : "md";
  const density =
    cached &&
    typeof cached.density === "string" &&
    cached.density in VALID_DENSITIES
      ? cached.density
      : "spacious";
  const hasBackgroundImage =
    cached && typeof cached.hasBackgroundImage === "boolean"
      ? cached.hasBackgroundImage
      : false;

  const systemPrefersDark = Boolean(
    window.matchMedia?.("(prefers-color-scheme: dark)").matches,
  );

  const effectiveColorMode =
    theme in FIXED_DARK_THEMES
      ? "dark"
      : colorMode === "system"
        ? systemPrefersDark
          ? "dark"
          : "light"
        : colorMode;

  const root = document.documentElement;
  root.dataset.theme = theme;
  root.dataset.colorMode = effectiveColorMode;
  root.dataset.fontFamily = fontFamily;
  root.dataset.fontScale = fontScale;
  root.dataset.density = density;
  root.dataset.hasBackground = hasBackgroundImage ? "true" : "false";
  root.style.colorScheme = effectiveColorMode;
  root.style.backgroundColor = BOOT_BACKGROUNDS[theme][effectiveColorMode];
})();
