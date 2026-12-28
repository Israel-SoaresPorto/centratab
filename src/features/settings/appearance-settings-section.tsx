import { ImagePlus, Moon, Trash2 } from "lucide-react";
import { type ChangeEvent, memo, useCallback, useRef, useState } from "react";
import {
  applyThemeSelection,
  COLOR_MODE_OPTIONS,
  DENSITY_OPTIONS,
  FONT_FAMILY_OPTIONS,
  FONT_SCALE_OPTIONS,
  isFixedDarkTheme,
  resolveEffectiveColorMode,
  THEME_CONFIGS,
} from "@/app/config/appearance";
import type {
  ColorMode,
  Density,
  FontFamily,
  FontScale,
  ThemeId,
} from "@/app/settings/schema";
import {
  notifyBackgroundImageChanged,
  useSystemPrefersDark,
} from "@/features/appearance/use-appearance";
import { useSettings } from "@/features/settings/settings-context";
import {
  ALLOWED_BACKGROUND_MIME_TYPES,
  BackgroundImageValidationError,
  deleteBackgroundImage,
  saveBackgroundImage,
  validateBackgroundImageFile,
} from "@/platform/background-storage";
import { Button } from "@/shared/components/ui/button";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/shared/components/ui/toggle-group";
import { cn } from "@/shared/utils/cn";

const ACCEPTED_IMAGE_TYPES = ALLOWED_BACKGROUND_MIME_TYPES.join(",");
const MOON_ICON = <Moon className="size-3 shrink-0" aria-hidden="true" />;
const IMAGE_PLUS_ICON = <ImagePlus className="size-4" aria-hidden="true" />;
const TRASH_ICON = <Trash2 className="size-4" aria-hidden="true" />;

const FONT_PREVIEW_CLASS: Readonly<Record<FontFamily, string>> = {
  sans: "font-sans",
  serif: "font-serif",
  mono: "font-mono",
};

/**
 * Seção de personalização visual nas configurações (temas, modo de cor,
 * tipografia, tamanho de fonte, densidade da grade e imagem de fundo local).
 */
export const AppearanceSettingsSection = memo(
  function AppearanceSettingsSection() {
    const { settings, updateSettings } = useSettings();
    const systemPrefersDark = useSystemPrefersDark();
    const {
      theme,
      colorMode,
      fontFamily,
      fontScale,
      density,
      hasBackgroundImage,
    } = settings.appearance;

    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [isUpdatingBackground, setIsUpdatingBackground] = useState(false);
    const [backgroundError, setBackgroundError] = useState<string | null>(null);

    const selectedThemeIsFixedDark = isFixedDarkTheme(theme);

    const handleSelectTheme = useCallback(
      (nextTheme: ThemeId) => {
        void updateSettings((current) => ({
          ...current,
          appearance: applyThemeSelection(current.appearance, nextTheme),
        }));
      },
      [updateSettings],
    );

    const handleSelectColorMode = useCallback(
      (nextColorMode: ColorMode) => {
        void updateSettings((current) => ({
          ...current,
          appearance: {
            ...current.appearance,
            colorMode: nextColorMode,
          },
        }));
      },
      [updateSettings],
    );

    const handleSelectFontFamily = useCallback(
      (nextFontFamily: FontFamily) => {
        void updateSettings((current) => ({
          ...current,
          appearance: {
            ...current.appearance,
            fontFamily: nextFontFamily,
          },
        }));
      },
      [updateSettings],
    );

    const handleSelectFontScale = useCallback(
      (nextFontScale: FontScale) => {
        void updateSettings((current) => ({
          ...current,
          appearance: {
            ...current.appearance,
            fontScale: nextFontScale,
          },
        }));
      },
      [updateSettings],
    );

    const handleSelectDensity = useCallback(
      (nextDensity: Density) => {
        void updateSettings((current) => ({
          ...current,
          appearance: {
            ...current.appearance,
            density: nextDensity,
          },
        }));
      },
      [updateSettings],
    );

    const handleOpenFilePicker = useCallback(() => {
      setBackgroundError(null);
      fileInputRef.current?.click();
    }, []);

    const handleBackgroundFileChange = useCallback(
      async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;

        const validation = validateBackgroundImageFile(file);
        if (!validation.valid) {
          setBackgroundError(validation.message);
          return;
        }

        setBackgroundError(null);
        setIsUpdatingBackground(true);

        try {
          await saveBackgroundImage(file);
          await updateSettings((current) => ({
            ...current,
            appearance: {
              ...current.appearance,
              hasBackgroundImage: true,
            },
          }));
          notifyBackgroundImageChanged();
        } catch (error) {
          if (error instanceof BackgroundImageValidationError) {
            setBackgroundError(error.message);
          } else {
            setBackgroundError(
              "Não foi possível salvar a imagem de fundo localmente.",
            );
          }
        } finally {
          setIsUpdatingBackground(false);
        }
      },
      [updateSettings],
    );

    const handleRemoveBackground = useCallback(async () => {
      setBackgroundError(null);
      setIsUpdatingBackground(true);

      try {
        await deleteBackgroundImage();
        await updateSettings((current) => ({
          ...current,
          appearance: {
            ...current.appearance,
            hasBackgroundImage: false,
          },
        }));
        notifyBackgroundImageChanged();
      } catch {
        setBackgroundError("Não foi possível remover a imagem de fundo.");
      } finally {
        setIsUpdatingBackground(false);
      }
    }, [updateSettings]);

    return (
      <section
        aria-labelledby="settings-appearance-heading"
        className="space-y-5"
      >
        <h3
          id="settings-appearance-heading"
          className="text-xs font-medium tracking-wide text-muted-foreground uppercase"
        >
          Aparência
        </h3>

        {/* Seleção de Tema */}
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-foreground">Tema</legend>
          <ToggleGroup
            value={[theme]}
            onValueChange={(values) => {
              const nextTheme = values[0] as ThemeId;
              handleSelectTheme(nextTheme);
            }}
            className="w-full grid grid-cols-2 gap-1.5"
            size="lg"
          >
            {THEME_CONFIGS.map((config) => {
              const isSelected = theme === config.id;
              const previewMode = resolveEffectiveColorMode(
                config.id,
                colorMode,
                systemPrefersDark,
              );
              const swatches = config.swatches[previewMode];

              return (
                <ToggleGroupItem
                  key={config.id}
                  value={config.id}
                  aria-pressed={isSelected}
                  className={cn(
                    "flex cursor-pointer flex-col items-start gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring h-fit",
                    isSelected
                      ? "border-primary bg-accent/70 ring-1 ring-primary"
                      : "border-border/70 bg-background/60 hover:border-border hover:bg-accent/40",
                  )}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span
                      className="flex items-center gap-1"
                      aria-hidden="true"
                    >
                      <span
                        className="size-4 rounded-full border border-black/15"
                        style={{ backgroundColor: swatches.background }}
                      />
                      <span
                        className="size-4 rounded-full border border-black/15"
                        style={{ backgroundColor: swatches.surface }}
                      />
                      <span
                        className="size-4 rounded-full border border-black/15"
                        style={{ backgroundColor: swatches.accent }}
                      />
                    </span>

                    {config.fixedColorMode === "dark" ? (
                      <span
                        title="Tema escuro fixo"
                        className="inline-flex items-center gap-1 rounded-sm bg-muted px-1.5 py-0.5 text-xs text-muted-foreground"
                      >
                        {MOON_ICON}
                        <span className="sr-only">Tema escuro fixo</span>
                      </span>
                    ) : null}
                  </div>

                  <span className="truncate text-xs font-medium text-foreground">
                    {config.label}
                  </span>
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
        </fieldset>

        {/* Modo de Cor */}
        <fieldset
          aria-describedby="settings-color-mode-hint"
          className="space-y-2"
        >
          <legend className="text-sm font-medium text-foreground">
            Modo de cor
          </legend>
          <ToggleGroup
            value={[colorMode]}
            onValueChange={(colorMode) => {
              const nextColorMode = colorMode[0] as ColorMode;
              handleSelectColorMode(nextColorMode);
            }}
            className="w-full grid grid-cols-3 gap-1.5"
            size="sm"
          >
            {COLOR_MODE_OPTIONS.map((option) => {
              const isSelected = colorMode === option.id;
              return (
                <ToggleGroupItem
                  key={option.id}
                  value={option.id}
                  variant={isSelected ? "default" : "outline"}
                  aria-pressed={isSelected}
                  className="aria-pressed:bg-primary aria-pressed:text-primary-foreground bg-background/60 text-foreground hover:bg-accent/50"
                >
                  {option.label}
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
          <p
            id="settings-color-mode-hint"
            className={cn(
              "text-xs",
              selectedThemeIsFixedDark
                ? "text-foreground"
                : "text-muted-foreground",
            )}
          >
            Dracula e Midnight permanecem sempre no modo escuro.
          </p>
        </fieldset>

        {/* Família Tipográfica */}
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-foreground">
            Tipografia
          </legend>
          <ToggleGroup
            value={[fontFamily]}
            onValueChange={(values) => {
              const nextFontFamily = values[0] as FontFamily;
              handleSelectFontFamily(nextFontFamily);
            }}
            className="w-full grid grid-cols-3 gap-1.5"
            size="lg"
          >
            {FONT_FAMILY_OPTIONS.map((option) => {
              const isSelected = fontFamily === option.id;
              return (
                <ToggleGroupItem
                  key={option.id}
                  value={option.id}
                  variant={isSelected ? "default" : "outline"}
                  aria-label={option.label}
                  aria-pressed={isSelected}
                  className="flex flex-col p-2 h-fit aria-pressed:bg-primary aria-pressed:text-primary-foreground bg-background/60 text-foreground hover:bg-accent/50"
                >
                  <span
                    className={cn(
                      "text-xs font-medium",
                      FONT_PREVIEW_CLASS[option.id],
                    )}
                  >
                    {option.label}
                  </span>
                  {option.description ? (
                    <span
                      className={cn(
                        "truncate text-xs",
                        isSelected
                          ? "text-primary-foreground/80"
                          : "text-muted-foreground",
                      )}
                    >
                      {option.description}
                    </span>
                  ) : null}
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
        </fieldset>

        {/* Tamanho da Fonte */}
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-foreground">
            Tamanho da fonte
          </legend>
          <ToggleGroup
            value={[fontScale]}
            onValueChange={(values) => {
              const nextFontScale = values[0] as FontScale;
              handleSelectFontScale(nextFontScale);
            }}
            className="w-full grid grid-cols-3 gap-1.5"
            size="sm"
          >
            {FONT_SCALE_OPTIONS.map((option) => {
              const isSelected = fontScale === option.id;
              return (
                <ToggleGroupItem
                  key={option.id}
                  value={option.id}
                  size="sm"
                  variant={isSelected ? "default" : "outline"}
                  aria-pressed={isSelected}
                  className="aria-pressed:bg-primary aria-pressed:text-primary-foreground bg-background/60 text-foreground hover:bg-accent/50"
                >
                  {option.label}
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
        </fieldset>

        {/* Densidade da Grade */}
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-foreground">
            Densidade da grade
          </legend>
          <ToggleGroup
            value={[density]}
            onValueChange={(values) => {
              const nextDensity = values[0] as Density;
              handleSelectDensity(nextDensity);
            }}
            className="w-full grid grid-cols-2 gap-1.5"
            size="sm"
          >
            {DENSITY_OPTIONS.map((option) => {
              const isSelected = density === option.id;
              return (
                <ToggleGroupItem
                  key={option.id}
                  value={option.id}
                  size="sm"
                  variant={isSelected ? "default" : "outline"}
                  aria-pressed={isSelected}
                  className="aria-pressed:bg-primary aria-pressed:text-primary-foreground bg-background/60 text-foreground hover:bg-accent/50"
                >
                  {option.label}
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
        </fieldset>

        {/* Imagem de Fundo Local */}
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-foreground">
            Imagem de fundo
          </legend>
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES}
            aria-label="Selecionar imagem de fundo"
            className="sr-only"
            onChange={handleBackgroundFileChange}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isUpdatingBackground}
              onClick={handleOpenFilePicker}
            >
              {IMAGE_PLUS_ICON}
              {hasBackgroundImage ? "Trocar imagem" : "Escolher imagem"}
            </Button>

            {hasBackgroundImage && (
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={isUpdatingBackground}
                onClick={handleRemoveBackground}
              >
                {TRASH_ICON}
                Remover imagem
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Armazenada localmente para uso offline (JPEG, PNG, WebP, AVIF ou GIF
            até 15 MB), com contraste automático.
          </p>
          {backgroundError ? (
            <p role="alert" className="text-xs font-medium text-destructive">
              {backgroundError}
            </p>
          ) : null}
        </fieldset>
      </section>
    );
  },
);
