import { Download, Upload } from "lucide-react";
import { type ChangeEvent, memo, useCallback, useRef, useState } from "react";
import {
  createSettingsExportFilename,
  type ExportableUserSettings,
  mergeImportedSettings,
  parseImportedSettingsJson,
  serializeSettingsForExport,
  validateSettingsImportFile,
} from "@/app/settings/backup";
import { useSettings } from "@/features/settings/settings-context";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import { Button } from "@/shared/components/ui/button";
import { downloadTextFile } from "@/shared/utils/file-download";

const DOWNLOAD_ICON = <Download className="size-4" aria-hidden="true" />;
const UPLOAD_ICON = <Upload className="size-4" aria-hidden="true" />;

interface BackupFeedback {
  type: "success" | "error";
  message: string;
}

function formatCount(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function formatImportDescription(imported: ExportableUserSettings): string {
  const shortcutsLabel = formatCount(
    imported.shortcuts.length,
    "atalho",
    "atalhos",
  );
  const groupsLabel = formatCount(
    imported.shortcutGroups.length,
    "grupo",
    "grupos",
  );

  return `Isso substituirá suas configurações atuais de aparência, funcionalidades, ${shortcutsLabel} e ${groupsLabel}. A imagem de fundo local será preservada.`;
}

/**
 * Seção de backup (exportação e importação em JSON) no painel de configurações.
 */
export const BackupSettingsSection = memo(function BackupSettingsSection() {
  const { settings, updateSettings } = useSettings();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingImport, setPendingImport] =
    useState<ExportableUserSettings | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [feedback, setFeedback] = useState<BackupFeedback | null>(null);

  const handleExport = useCallback(() => {
    try {
      const json = serializeSettingsForExport(settings);
      const filename = createSettingsExportFilename();
      downloadTextFile(json, filename);
      setFeedback({
        type: "success",
        message: "Configurações exportadas com sucesso.",
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Não foi possível exportar as configurações.",
      });
    }
  }, [settings]);

  const handleOpenImportPicker = useCallback(() => {
    setFeedback(null);
    fileInputRef.current?.click();
  }, []);

  const handleImportFileChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;

      const fileValidation = validateSettingsImportFile(file);
      if (!fileValidation.ok) {
        setFeedback({ type: "error", message: fileValidation.error });
        return;
      }

      setFeedback(null);
      setIsProcessing(true);

      try {
        const rawJson = await file.text();
        const parsed = parseImportedSettingsJson(rawJson);

        if (!parsed.ok) {
          setFeedback({ type: "error", message: parsed.error });
          return;
        }

        setPendingImport(parsed.value);
      } catch {
        setFeedback({
          type: "error",
          message: "Não foi possível ler o arquivo selecionado.",
        });
      } finally {
        setIsProcessing(false);
      }
    },
    [],
  );

  const handleDialogOpenChange = useCallback(
    (open: boolean) => {
      if (!open && !isProcessing) {
        setPendingImport(null);
      }
    },
    [isProcessing],
  );

  const handleConfirmImport = useCallback(async () => {
    if (!pendingImport) return;
    const imported = pendingImport;
    setIsProcessing(true);

    try {
      await updateSettings((current) =>
        mergeImportedSettings(current, imported),
      );
      setPendingImport(null);
      setFeedback({
        type: "success",
        message: "Configurações importadas com sucesso.",
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Não foi possível salvar as configurações importadas.",
      });
    } finally {
      setIsProcessing(false);
    }
  }, [pendingImport, updateSettings]);

  return (
    <section aria-labelledby="settings-backup-heading" className="space-y-3">
      <h3
        id="settings-backup-heading"
        className="text-xs font-medium tracking-wide text-muted-foreground uppercase"
      >
        Backup
      </h3>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        aria-label="Importar arquivo de configurações JSON"
        className="sr-only"
        onChange={handleImportFileChange}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isProcessing}
          onClick={handleExport}
        >
          {DOWNLOAD_ICON}
          Exportar JSON
        </Button>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isProcessing}
          onClick={handleOpenImportPicker}
        >
          {UPLOAD_ICON}
          Importar JSON
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        Exporte ou restaure suas preferências, atalhos e grupos em JSON. A
        imagem de fundo permanece apenas neste navegador.
      </p>

      {feedback?.type === "error" && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {feedback.message}
        </p>
      )}

      {feedback?.type === "success" && (
        <p role="status" className="text-xs font-medium text-foreground">
          {feedback.message}
        </p>
      )}

      <AlertDialog
        open={pendingImport !== null}
        onOpenChange={handleDialogOpenChange}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Substituir configurações atuais?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingImport ? formatImportDescription(pendingImport) : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isProcessing}
              onClick={handleConfirmImport}
            >
              Substituir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
});
