import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  createDefaultUserSettings,
  DEFAULT_USER_SETTINGS,
  normalizeUserSettings,
  type UserSettings,
} from "@/app/settings/schema";
import {
  loadSettings,
  resetSettings as resetStoredSettings,
  type SettingsUpdater,
  subscribeSettings,
  updateSettings as updateStoredSettings,
} from "@/platform/storage";

export interface SettingsContextValue {
  settings: UserSettings;
  isLoaded: boolean;
  updateSettings: (updater: SettingsUpdater) => Promise<UserSettings>;
  resetSettings: () => Promise<UserSettings>;
}

export interface SettingsProviderProps {
  children: ReactNode;
}

const DEFAULT_SETTINGS_CONTEXT: SettingsContextValue = {
  settings: DEFAULT_USER_SETTINGS,
  isLoaded: true,
  updateSettings: updateStoredSettings,
  resetSettings: resetStoredSettings,
};

const SettingsContext = createContext<SettingsContextValue>(
  DEFAULT_SETTINGS_CONTEXT,
);

/**
 * Provedor de configurações persistidas em `browser.storage.local`.
 * Inicia com os padrões da v1 para evitar tela vazia, hidrata de forma assíncrona
 * no mount e sincroniza alterações externas entre abas via `subscribeSettings`.
 */
export function SettingsProvider({ children }: SettingsProviderProps) {
  const [settings, setSettings] = useState<UserSettings>(() =>
    createDefaultUserSettings(),
  );
  const [isLoaded, setIsLoaded] = useState(false);
  const hasLocalMutationRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    void loadSettings().then((loaded) => {
      if (cancelled) return;
      if (!hasLocalMutationRef.current) {
        setSettings(loaded);
      }
      setIsLoaded(true);
    });

    const unsubscribe = subscribeSettings((nextSettings) => {
      if (cancelled) return;
      setSettings(nextSettings);
      setIsLoaded(true);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const updateSettings = useCallback(async (updater: SettingsUpdater) => {
    hasLocalMutationRef.current = true;
    setSettings((current) => normalizeUserSettings(updater(current)));

    const saved = await updateStoredSettings(updater);
    setSettings(saved);
    return saved;
  }, []);

  const resetSettings = useCallback(async () => {
    hasLocalMutationRef.current = true;
    const defaults = createDefaultUserSettings();
    setSettings(defaults);

    const saved = await resetStoredSettings();
    setSettings(saved);
    return saved;
  }, []);

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      isLoaded,
      updateSettings,
      resetSettings,
    }),
    [settings, isLoaded, updateSettings, resetSettings],
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  return useContext(SettingsContext);
}
