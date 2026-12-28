import { AppearanceSettingsSection } from "@/features/settings/appearance-settings-section";
import { FeaturesSettingsSection } from "./features-settings-section";

/**
 * Conteúdo do painel de configurações, carregado sob demanda via React.lazy.
 */
export function SettingsPanelContent() {
  return (
    <div className="flex flex-col gap-6 py-1">
      <AppearanceSettingsSection />

      <hr className="border-border/70" />

      <FeaturesSettingsSection />
    </div>
  );
}
