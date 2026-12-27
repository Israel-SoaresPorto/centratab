import { BackgroundLayer } from "@/features/appearance/background-layer";
import { useAppearance } from "@/features/appearance/use-appearance";
import { Clock } from "@/features/clock/clock";
import { SearchBar } from "@/features/search/search-bar";
import FeatureEnable from "@/features/settings/feature-enable";
import { useSettings } from "@/features/settings/settings-context";
import { SettingsPanel } from "@/features/settings/settings-panel";
import { ShortcutsSection } from "@/features/shortcuts/shortcuts-section";
import { TooltipProvider } from "@/shared/components/ui/tooltip";
import { cn } from "@/shared/utils/cn";

export function App() {
  const { isLoaded } = useSettings();
  const { backgroundImageUrl } = useAppearance();

  if (!isLoaded) {
    return <div className="min-h-screen bg-background text-foreground" />;
  }

  return (
    <TooltipProvider>
      <div
        className={cn(
          "relative isolate min-h-screen text-foreground",
          backgroundImageUrl ? "bg-transparent" : "bg-background",
        )}
      >
        {backgroundImageUrl ? (
          <BackgroundLayer imageUrl={backgroundImageUrl} />
        ) : null}

        <header className="fixed top-4 right-4 z-10 flex items-center gap-2">
          <SettingsPanel />
        </header>

        <main className="mx-auto flex min-h-screen w-full max-w-screen-lg flex-col items-center justify-center gap-10 px-6 py-8">
          <FeatureEnable feature="clock">
            <Clock />
          </FeatureEnable>
          <SearchBar />
          <ShortcutsSection />
        </main>
      </div>
    </TooltipProvider>
  );
}

export default App;
