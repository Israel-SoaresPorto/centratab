import { Clock } from "@/features/clock/clock";
import { ShortcutsGrid } from "@/features/shortcuts/shortcut-grid";
import { DEFAULT_SHORTCUTS } from "@/app/config/home";

export function HomeView() {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col items-center justify-center gap-10 px-6 py-12">
      <Clock />
      <ShortcutsGrid shortcuts={DEFAULT_SHORTCUTS} />
    </div>
  );
}
