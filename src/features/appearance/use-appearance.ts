import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  type EffectiveColorMode,
  resolveEffectiveColorMode,
} from "@/app/config/appearance";
import { applyAppearanceToDocument } from "@/features/appearance/apply-appearance";
import { useSettings } from "@/features/settings/settings-context";
import { loadBackgroundImage } from "@/platform/background-storage";

const DARK_MEDIA_QUERY = "(prefers-color-scheme: dark)";

type BackgroundChangeListener = () => void;

const backgroundChangeListeners = new Set<BackgroundChangeListener>();

/**
 * Notifica consumidores ativos de que o `Blob` de imagem de fundo foi
 * substituído ou removido no IndexedDB (útil quando `hasBackgroundImage`
 * permanece `true` após trocar uma imagem por outra).
 */
export function notifyBackgroundImageChanged(): void {
  for (const listener of backgroundChangeListeners) {
    listener();
  }
}

function subscribeBackgroundImageChanged(
  listener: BackgroundChangeListener,
): () => void {
  backgroundChangeListeners.add(listener);
  return () => {
    backgroundChangeListeners.delete(listener);
  };
}

function getSystemPrefersDarkSnapshot(): boolean {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return false;
  }
  return window.matchMedia(DARK_MEDIA_QUERY).matches;
}

function getSystemPrefersDarkServerSnapshot(): boolean {
  return false;
}

function subscribeSystemPrefersDark(callback: () => void): () => void {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return () => {};
  }

  const mediaQuery = window.matchMedia(DARK_MEDIA_QUERY);
  if (typeof mediaQuery.addEventListener === "function") {
    mediaQuery.addEventListener("change", callback);
    return () => {
      mediaQuery.removeEventListener("change", callback);
    };
  }

  if (typeof mediaQuery.addEventListener === "function") {
    mediaQuery.addEventListener("change", callback);
    return () => {
      mediaQuery.removeEventListener("change", callback);
    };
  }

  return () => {};
}

/**
 * Observa a preferência `prefers-color-scheme: dark` do sistema de forma
 * sincronizada e livre de efeitos redundantes.
 */
export function useSystemPrefersDark(): boolean {
  return useSyncExternalStore(
    subscribeSystemPrefersDark,
    getSystemPrefersDarkSnapshot,
    getSystemPrefersDarkServerSnapshot,
  );
}

/**
 * Carrega e gerencia o ciclo de vida do `ObjectURL` da imagem de fundo salva no
 * IndexedDB, executando apenas quando `enabled` for verdadeiro.
 */
export function useBackgroundImageUrl(enabled: boolean): string | null {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const activeUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const revokeActiveUrl = () => {
      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
        activeUrlRef.current = null;
      }
    };

    if (!enabled) {
      revokeActiveUrl();
      setImageUrl(null);
      return;
    }

    let cancelled = false;
    let requestId = 0;

    const syncBackground = () => {
      const currentRequestId = ++requestId;

      void loadBackgroundImage().then((blob) => {
        if (cancelled || currentRequestId !== requestId) return;

        if (!blob) {
          revokeActiveUrl();
          setImageUrl(null);
          return;
        }

        const nextUrl = URL.createObjectURL(blob);
        revokeActiveUrl();
        activeUrlRef.current = nextUrl;
        setImageUrl(nextUrl);
      });
    };

    syncBackground();
    const unsubscribe = subscribeBackgroundImageChanged(syncBackground);

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [enabled]);

  useEffect(() => {
    return () => {
      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
        activeUrlRef.current = null;
      }
    };
  }, []);

  return imageUrl;
}

export interface AppearanceState {
  effectiveColorMode: EffectiveColorMode;
  hasBackgroundImage: boolean;
  backgroundImageUrl: string | null;
}

/**
 * Sincroniza as preferências de aparência do `SettingsContext` com o DOM
 * (Live Preview imediato após hidratação, preservando o estado anti-FOUC antes
 * de `isLoaded`) e gerencia a URL local da imagem de fundo.
 */
export function useAppearance(): AppearanceState {
  const { settings, isLoaded } = useSettings();
  const {
    theme,
    colorMode,
    fontFamily,
    fontScale,
    density,
    hasBackgroundImage,
  } = settings.appearance;

  const systemPrefersDark = useSystemPrefersDark();
  const effectiveColorMode = resolveEffectiveColorMode(
    theme,
    colorMode,
    systemPrefersDark,
  );

  useLayoutEffect(() => {
    if (!isLoaded) return;

    applyAppearanceToDocument(
      {
        theme,
        colorMode,
        fontFamily,
        fontScale,
        density,
        hasBackgroundImage,
      },
      systemPrefersDark,
    );
  }, [
    isLoaded,
    theme,
    colorMode,
    fontFamily,
    fontScale,
    density,
    hasBackgroundImage,
    systemPrefersDark,
  ]);

  const backgroundImageUrl = useBackgroundImageUrl(
    isLoaded && hasBackgroundImage,
  );

  return {
    effectiveColorMode,
    hasBackgroundImage: isLoaded && hasBackgroundImage,
    backgroundImageUrl,
  };
}
