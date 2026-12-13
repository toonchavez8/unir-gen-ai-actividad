import { Button } from "@/components/ui/button";
import { FiFileText, FiMenu, FiSave, FiTrash2 } from "react-icons/fi";

type AppHeaderProps = {
  libraryOpen: boolean;
  title: string;
  hasDocument: boolean;
  hasPendingChanges: boolean;
  saving: boolean;
  onToggleLibrary: () => void;
  onTitleChange: (title: string) => void;
  onSave: () => void;
  onDelete: () => void;
};

export function AppHeader({
  libraryOpen,
  title,
  hasDocument,
  hasPendingChanges,
  saving,
  onToggleLibrary,
  onTitleChange,
  onSave,
  onDelete,
}: AppHeaderProps) {
  return (
    <header className="z-20 flex h-[72px] shrink-0 items-center border-b border-border bg-topbar">
      <Button
        aria-label={libraryOpen ? "Cerrar biblioteca" : "Abrir biblioteca"}
        aria-expanded={libraryOpen}
        className="h-full w-[72px] shrink-0 rounded-none"
        onClick={onToggleLibrary}
        size="icon"
        variant="ghost"
      >
        <FiMenu aria-hidden="true" size={24} />
      </Button>

      <div className="flex h-full items-center border-r border-border px-6 text-sm font-bold tracking-[0.35em]">
        MARKDOWN
      </div>

      <div className="flex min-w-0 items-center gap-3 px-6">
        <FiFileText aria-hidden="true" className="text-muted-foreground" size={22} />
        <div className="grid min-w-0 gap-0.5">
          <span className="text-xs text-muted-foreground">Documento</span>
          {hasDocument ? (
            <input
              aria-label="Título de la nota"
              className="w-full max-w-[32vw] border-0 bg-transparent p-0 text-sm font-medium outline-none focus-visible:ring-0"
              disabled={saving}
              onChange={(event) => onTitleChange(event.target.value)}
              value={title}
            />
          ) : (
            <strong className="max-w-[32vw] truncate text-sm font-medium">Sin nota abierta</strong>
          )}
        </div>
      </div>

      <div className="ml-auto flex items-center gap-3 px-4">
        {hasDocument && (
          <>
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {hasPendingChanges ? "Cambios pendientes" : "Todo guardado"}
            </span>
            <Button aria-label="Eliminar nota" className="text-red-500 hover:bg-red-500/10 hover:text-red-400" onClick={onDelete} size="icon" variant="ghost">
              <FiTrash2 aria-hidden="true" size={19} />
            </Button>
          </>
        )}
        <Button disabled={!hasDocument || !hasPendingChanges || saving} onClick={onSave}>
          <FiSave aria-hidden="true" size={16} />
          {saving ? "Guardando…" : "Guardar cambios"}
        </Button>
      </div>
    </header>
  );
}
