import type { FeaturesSettings } from "@/app/settings/schema";
import { useSettings } from "@/features/settings/settings-context";

export interface FeatureEnableProps {
  feature: keyof FeaturesSettings;
  children: React.ReactNode;
}

export default function FeatureEnable({
  feature,
  children,
}: FeatureEnableProps) {
  const { settings } = useSettings();

  if (!settings.features[feature]) {
    return null;
  }

  return <>{children}</>;
}
