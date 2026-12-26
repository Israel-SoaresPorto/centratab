import { useEffect, useRef } from "react";
import { usePanels } from "@/shared/components/expandable-panel/panel-context";

export const SHORTCUT_FORM_PANEL_ID = "shortcut-form";
export const GROUP_FORM_PANEL_ID = "group-form";
export const DELETE_GROUP_PANEL_ID = "delete-group";

/**
 * Sincroniza um modal controlado de atalhos/grupos com o `PanelProvider`,
 * garantindo apenas um painel aberto por vez e bloqueando atalhos globais
 * (como `/`) enquanto o modal estiver aberto.
 */
export function useShortcutModalPanel(
  panelId: string,
  open: boolean,
  onOpenChange: (open: boolean) => void,
): void {
  const { activePanelId, openPanel, closePanel } = usePanels();
  const wasActiveRef = useRef(false);

  useEffect(() => {
    if (!open) {
      closePanel(panelId);
      return;
    }

    openPanel(panelId);
    return () => {
      closePanel(panelId);
    };
  }, [open, panelId, openPanel, closePanel]);

  useEffect(() => {
    if (!open) {
      wasActiveRef.current = false;
      return;
    }

    if (activePanelId === panelId) {
      wasActiveRef.current = true;
      return;
    }

    if (wasActiveRef.current) {
      wasActiveRef.current = false;
      onOpenChange(false);
    }
  }, [open, activePanelId, panelId, onOpenChange]);
}
