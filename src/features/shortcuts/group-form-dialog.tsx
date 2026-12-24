import { type FormEvent, useId, useRef, useState } from "react";
import { normalizeShortcutGroupTitle } from "@/app/config/shortcuts";
import {
  GROUP_FORM_PANEL_ID,
  useShortcutModalPanel,
} from "@/features/shortcuts/use-shortcut-modal-panel";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";

export interface GroupFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "rename";
  initialTitle?: string;
  onSubmit: (title: string) => void;
}

/**
 * Modal de criação e renomeação de grupos de atalhos,
 * integrado com o `PanelProvider`.
 */
export function GroupFormDialog({
  open,
  onOpenChange,
  mode,
  initialTitle,
  onSubmit,
}: GroupFormDialogProps) {
  useShortcutModalPanel(GROUP_FORM_PANEL_ID, open, onOpenChange);

  const titleFieldId = useId();
  const titleErrorId = useId();
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const [wasOpen, setWasOpen] = useState(open);
  const [title, setTitle] = useState(() => initialTitle ?? "");
  const [error, setError] = useState<string | null>(null);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setTitle(initialTitle ?? "");
      setError(null);
    }
  }

  const isRename = mode === "rename";
  const dialogTitle = isRename ? "Renomear grupo" : "Novo grupo";
  const dialogDescription = isRename
    ? "Escolha um novo nome para este grupo de atalhos."
    : "Organize seus atalhos em uma pasta na tela inicial.";
  const submitLabel = isRename ? "Salvar" : "Criar grupo";

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = normalizeShortcutGroupTitle(title);
    if (!result.ok) {
      setError(result.error);
      titleInputRef.current?.focus();
      return;
    }

    onSubmit(result.value);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => onOpenChange(nextOpen)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{dialogTitle}</DialogTitle>
          <DialogDescription>{dialogDescription}</DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-1.5">
            <label
              htmlFor={titleFieldId}
              className="text-sm font-medium text-foreground"
            >
              Nome do grupo
            </label>
            <Input
              ref={titleInputRef}
              id={titleFieldId}
              type="text"
              value={title}
              placeholder="Ex.: Trabalho"
              aria-invalid={error !== null}
              aria-describedby={error ? titleErrorId : undefined}
              onChange={(event) => {
                setTitle(event.target.value);
                if (error) setError(null);
              }}
            />
            {error ? (
              <p
                id={titleErrorId}
                role="alert"
                className="text-xs text-destructive"
              >
                {error}
              </p>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit">{submitLabel}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
