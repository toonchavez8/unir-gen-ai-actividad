"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { FiFolderPlus, FiX } from "react-icons/fi";
import { Button } from "@/components/ui/button";

type CreateFolderDialogProps = {
  open: boolean;
  parentFolderName: string | null;
  onClose: () => void;
  onCreate: (name: string) => Promise<boolean>;
};

export function CreateFolderDialog({
  open,
  parentFolderName,
  onClose,
  onCreate,
}: CreateFolderDialogProps) {
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) nameInputRef.current?.focus();
  }, [open]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName || creating) return;

    setCreating(true);
    try {
      if (await onCreate(trimmedName)) {
        setName("");
        onClose();
      }
    } finally {
      setCreating(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/60 p-4">
      <section
        aria-labelledby="create-folder-title"
        aria-modal="true"
        className="w-full max-w-md rounded-lg border border-border bg-card p-6 shadow-2xl"
        role="dialog"
      >
        <div className="flex items-center gap-2">
          <FiFolderPlus aria-hidden="true" className="text-primary" size={19} />
          <h2 className="text-lg font-semibold" id="create-folder-title">
            Nueva carpeta
          </h2>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          {parentFolderName
            ? `Se creará dentro de «${parentFolderName}».`
            : "Se creará en el nivel principal de la biblioteca."}
        </p>
        <form className="mt-5" onSubmit={(event) => void handleSubmit(event)}>
          <label
            className="grid gap-2 text-sm font-medium"
            htmlFor="folder-name"
          >
            Nombre
            <input
              className="h-10 rounded-md border border-input bg-background px-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              id="folder-name"
              onChange={(event) => setName(event.target.value)}
              placeholder="Ej. Apuntes"
              ref={nameInputRef}
              value={name}
            />
          </label>
          <div className="mt-6 flex justify-end gap-2">
            <Button
              disabled={creating}
              onClick={() => {
                setName("");
                onClose();
              }}
              variant="ghost"
            >
              <FiX aria-hidden="true" /> Cancelar
            </Button>
            <Button disabled={creating || !name.trim()} type="submit">
              <FiFolderPlus aria-hidden="true" />
              {creating ? "Creando…" : "Crear carpeta"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
