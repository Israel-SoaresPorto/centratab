import { Clock } from "@/features/clock/clock";
import { SearchBar } from "@/features/search/search-bar";
import FeatureEnable from "@/features/settings/feature-enable";
import { useSettings } from "@/features/settings/settings-context";
import { ShortcutsGrid } from "@/features/shortcuts/shortcut-grid";

export function App() {
  const { settings, isLoaded } = useSettings();

  if (!isLoaded) {
    return <div className="min-h-screen bg-background text-foreground" />;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col items-center justify-center gap-10 px-6 py-12">
        <FeatureEnable feature="clock">
          <Clock />
        </FeatureEnable>
        <SearchBar />
        <ShortcutsGrid shortcuts={settings.shortcuts} />
      </main>
    </div>
  );
}

export default App;
