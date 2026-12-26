import { Clock } from "@/features/clock/clock";
import { SearchBar } from "@/features/search/search-bar";
import FeatureEnable from "@/features/settings/feature-enable";
import { useSettings } from "@/features/settings/settings-context";
import { SettingsPanel } from "@/features/settings/settings-panel";
import { ShortcutsSection } from "@/features/shortcuts/shortcuts-section";
import { TooltipProvider } from "@/shared/components/ui/tooltip";

export function App() {
  const { isLoaded } = useSettings();

  if (!isLoaded) {
    return <div className="min-h-screen bg-background text-foreground" />;
  }

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-background text-foreground">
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
