import { memo, useState } from "react";
import { cn } from "@/shared/utils/cn";

export interface BackgroundLayerProps {
  imageUrl: string | null;
}

/**
 * Camada fixa de imagem de fundo local com fade-in suave e sobreposição
 * automática (scrim + leve blur) adaptada ao tema ativo para preservar a
 * legibilidade da tela Início.
 */
export const BackgroundLayer = memo(function BackgroundLayer({
  imageUrl,
}: BackgroundLayerProps) {
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);

  if (!imageUrl) {
    return null;
  }

  const isLoaded = loadedUrl === imageUrl;

  return (
    <div
      aria-hidden="true"
      data-slot="background-layer"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background select-none"
    >
      <img
        src={imageUrl}
        alt=""
        decoding="async"
        draggable={false}
        onLoad={() => setLoadedUrl(imageUrl)}
        className={cn(
          "size-full object-cover transition-opacity duration-300",
          isLoaded ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        data-slot="background-scrim"
        className="absolute inset-0 bg-(--bg-scrim) backdrop-blur-[2px]"
      />
    </div>
  );
});
