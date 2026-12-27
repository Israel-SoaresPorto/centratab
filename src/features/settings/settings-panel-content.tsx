import { useCallback } from "react";
import { AppearanceSettingsSection } from "@/features/settings/appearance-settings-section";
import { useSettings } from "@/features/settings/settings-context";
import { Switch } from "@/shared/components/ui/switch";

/**
 * Conteúdo do painel de configurações, carregado sob demanda via React.lazy.
 */
export function SettingsPanelContent() {
  const { settings, updateSettings } = useSettings();

  const handleToggleClock = useCallback(
    (checked: boolean) => {
      void updateSettings((current) => ({
        ...current,
        features: {
          ...current.features,
          clock: checked,
        },
      }));
    },
    [updateSettings],
  );

  return (
    <div className="flex flex-col gap-6 py-1">
      <AppearanceSettingsSection />

      <hr className="border-border/70" />

      <section
        aria-labelledby="settings-features-heading"
        className="space-y-3"
      >
        <h3
          id="settings-features-heading"
          className="text-xs font-medium tracking-wide text-muted-foreground uppercase"
        >
          Funcionalidades
        </h3>

        <div className="flex items-center justify-between gap-4 rounded-lg border border-border/60 bg-background/50 px-3 py-2.5">
          <div className="flex flex-col gap-0.5">
            <label
              htmlFor="settings-clock-switch"
              className="cursor-pointer text-sm font-medium text-foreground"
            >
              Relógio
            </label>
            <p
              id="settings-clock-description"
              className="text-xs text-muted-foreground"
            >
              Exibe a hora e a data na tela inicial.
            </p>
          </div>

          <Switch
            id="settings-clock-switch"
            aria-describedby="settings-clock-description"
            checked={settings.features.clock}
            onCheckedChange={handleToggleClock}
          />
        </div>
      </section>
    </div>
  );
}
