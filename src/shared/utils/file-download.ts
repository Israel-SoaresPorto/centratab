/**
 * Dispara o download local de um arquivo de texto no navegador via `Blob` e `<a download>`.
 */
export function downloadTextFile(
  content: string,
  filename: string,
  mimeType = "application/json;charset=utf-8",
): void {
  const blob = new Blob([content], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.rel = "noopener";
  anchor.style.display = "none";

  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
  }
}
