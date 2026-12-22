import { useSettings } from "@/app/settings/settings-context";
import { Clock } from "@/features/clock/clock";
import { SearchBar } from "@/features/search/search-bar";
import { ShortcutsGrid } from "@/features/shortcuts/shortcut-grid";

export function HomeView() {
  const { settings } = useSettings();

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col items-center justify-center gap-10 px-6 py-12">
      <Clock />
      <SearchBar />
      <ShortcutsGrid shortcuts={settings.shortcuts} />
    </div>
  );
}
