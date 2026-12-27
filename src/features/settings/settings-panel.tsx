import { Settings } from "lucide-react";
import { lazy } from "react";
import { ExpandablePanel } from "@/shared/components/expandable-panel/expandable-panel";
import { Button } from "@/shared/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/shared/components/ui/tooltip";

export const SETTINGS_PANEL_ID = "settings";

const SettingsPanelContent = lazy(() =>
  import("@/features/settings/settings-panel-content").then((module) => ({
    default: module.SettingsPanelContent,
  })),
);

/**
 * Gatilho e painel Dialog de configurações da tela Início.
 */
export function SettingsPanel() {
  return (
    <Tooltip>
      <ExpandablePanel
        id={SETTINGS_PANEL_ID}
        variant="dialog"
        title="Configurações"
        description="Personalize as funcionalidades exibidas na tela inicial."
        trigger={
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                aria-label="Configurações"
                data-slot="settings-trigger"
              />
            }
          >
            <Settings className="size-4" aria-hidden="true" />
          </TooltipTrigger>
        }
      >
        <SettingsPanelContent />
      </ExpandablePanel>
      <TooltipContent side="left">Configurações</TooltipContent>
    </Tooltip>
  );
}
