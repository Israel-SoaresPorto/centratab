import type { UserSettings } from "@/app/settings/schema";

export type ExtensionGlobal = {
  chrome: {
    storage: {
      local: {
        get: (key: string) => Promise<Record<string, UserSettings | undefined>>;
        set: (data: Record<string, UserSettings>) => Promise<void>;
      };
    };
  };
};
