import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

export interface PanelContextValue {
  activePanelId: string | null;
  isAnyPanelOpen: boolean;
  isPanelOpen: (id: string) => boolean;
  openPanel: (id: string) => void;
  closePanel: (id?: string) => void;
}

export interface PanelProviderProps {
  children: ReactNode;
}

const DEFAULT_PANEL_CONTEXT: PanelContextValue = {
  activePanelId: null,
  isAnyPanelOpen: false,
  isPanelOpen: () => false,
  openPanel: () => {},
  closePanel: () => {},
};

const PanelContext = createContext<PanelContextValue>(DEFAULT_PANEL_CONTEXT);

/**
 * Gerencia os painéis expansíveis da tela Início, garantindo que apenas um
 * painel permaneça aberto por vez e expondo o estado para bloqueio de atalhos globais.
 */
export function PanelProvider({ children }: PanelProviderProps) {
  const [activePanelId, setActivePanelId] = useState<string | null>(null);

  const openPanel = useCallback((id: string) => {
    setActivePanelId(id);
  }, []);

  const closePanel = useCallback((id?: string) => {
    setActivePanelId((current) => {
      if (id !== undefined && current !== id) {
        return current;
      }
      return null;
    });
  }, []);

  const isPanelOpen = useCallback(
    (id: string) => activePanelId === id,
    [activePanelId],
  );

  const value = useMemo<PanelContextValue>(
    () => ({
      activePanelId,
      isAnyPanelOpen: activePanelId !== null,
      isPanelOpen,
      openPanel,
      closePanel,
    }),
    [activePanelId, isPanelOpen, openPanel, closePanel],
  );

  return (
    <PanelContext.Provider value={value}>{children}</PanelContext.Provider>
  );
}

export function usePanels(): PanelContextValue {
  return useContext(PanelContext);
}
