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

const SettingsContext = createContext<SettingsContextValue | null>(null);

/**
 * Provedor de configurações persistidas em `browser.storage.local`.
 * Hidrata de forma assíncrona no mount, aplica atualizações otimistas com rollback
 * em caso de falha de persistência e sincroniza alterações externas entre abas
 * via `subscribeSettings`.
 */
export function SettingsProvider({ children }: SettingsProviderProps) {
  const [settings, setSettings] = useState<UserSettings>(() =>
    createDefaultUserSettings(),
  );
  const [isLoaded, setIsLoaded] = useState(false);
  const hasLocalMutationRef = useRef(false);
  const pendingWritesRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    let cancelled = false;

    void loadSettings().then((loaded) => {
      if (cancelled) return;
      if (!hasLocalMutationRef.current) {
        setSettings(loaded);
      }
      setIsLoaded(true);
    });

    const unsubscribe = subscribeSettings((nextSettings) => {
      if (cancelled || pendingWritesRef.current > 0) return;
      setSettings(nextSettings);
      setIsLoaded(true);
    });

    return () => {
      isMountedRef.current = false;
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const syncFromStorageOnError = useCallback(async () => {
    const persisted = await loadSettings();
    if (isMountedRef.current && pendingWritesRef.current === 0) {
      setSettings(persisted);
    }
  }, []);

  const updateSettings = useCallback(
    async (updater: SettingsUpdater) => {
      hasLocalMutationRef.current = true;
      pendingWritesRef.current += 1;
      setSettings((current) => normalizeUserSettings(updater(current)));

      try {
        const saved = await updateStoredSettings(updater);
        pendingWritesRef.current -= 1;

        if (isMountedRef.current && pendingWritesRef.current === 0) {
          setSettings(saved);
        }

        return saved;
      } catch (error) {
        pendingWritesRef.current -= 1;
        if (pendingWritesRef.current === 0) {
          await syncFromStorageOnError();
        }
        throw error;
      }
    },
    [syncFromStorageOnError],
  );

  const resetSettings = useCallback(async () => {
    hasLocalMutationRef.current = true;
    pendingWritesRef.current += 1;
    setSettings(createDefaultUserSettings());

    try {
      const saved = await resetStoredSettings();
      pendingWritesRef.current -= 1;

      if (isMountedRef.current && pendingWritesRef.current === 0) {
        setSettings(saved);
      }

      return saved;
    } catch (error) {
      pendingWritesRef.current -= 1;
      if (pendingWritesRef.current === 0) {
        await syncFromStorageOnError();
      }
      throw error;
    }
  }, [syncFromStorageOnError]);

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
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error(
      "useSettings deve ser utilizado dentro de SettingsProvider.",
    );
  }
  return context;
}
