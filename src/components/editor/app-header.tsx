import {
  FiClock,
  FiColumns,
  FiDownload,
  FiEdit3,
  FiEye,
  FiFileText,
  FiMenu,
  FiSave,
  FiTrash2,
} from "react-icons/fi";
import { Button } from "@/components/ui/button";
import type { EditorViewMode, ExportFormat } from "@/types/document";

type AppHeaderProps = {
  libraryCollapsed: boolean;
  viewMode: EditorViewMode;
  title: string;
  exportFormat: ExportFormat;
  hasDocument: boolean;
  hasPendingChanges: boolean;
  saving: boolean;
  onToggleLibrary: () => void;
  onViewModeChange: (mode: EditorViewMode) => void;
  onTitleChange: (title: string) => void;
  onExportFormatChange: (format: ExportFormat) => void;
  onExport: () => void;
  onOpenHistory: () => void;
  onSave: () => void;
  onDelete: () => void;
};

export function AppHeader({
  libraryCollapsed,
  viewMode,
  title,
  exportFormat,
  hasDocument,
  hasPendingChanges,
  saving,
  onToggleLibrary,
  onViewModeChange,
  onTitleChange,
  onExportFormatChange,
  onExport,
  onOpenHistory,
  onSave,
  onDelete,
}: AppHeaderProps) {
  return (
    <header className="z-20 flex h-[72px] shrink-0 items-center border-b border-border bg-topbar">
      <Button
        aria-label={
          libraryCollapsed ? "Expandir biblioteca" : "Minimizar biblioteca"
        }
        aria-expanded={!libraryCollapsed}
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

      <nav
        aria-label="Modo de vista"
        className="flex items-center gap-0.5 px-1 sm:gap-1 sm:px-2"
      >
        <Button
          aria-pressed={viewMode === "edit"}
          onClick={() => onViewModeChange("edit")}
          size="sm"
          title="Solo edición"
          variant={viewMode === "edit" ? "secondary" : "ghost"}
          className="px-2"
        >
          <FiEdit3 aria-hidden="true" />{" "}
          <span className="sr-only xl:not-sr-only">Editar</span>
        </Button>
        <Button
          aria-pressed={viewMode === "split"}
          onClick={() => onViewModeChange("split")}
          size="sm"
          title="Vista dividida"
          variant={viewMode === "split" ? "secondary" : "ghost"}
          className="px-2"
        >
          <FiColumns aria-hidden="true" />{" "}
          <span className="sr-only xl:not-sr-only">Dividida</span>
        </Button>
        <Button
          aria-pressed={viewMode === "preview"}
          onClick={() => onViewModeChange("preview")}
          size="sm"
          title="Solo vista previa"
          variant={viewMode === "preview" ? "secondary" : "ghost"}
          className="px-2"
        >
          <FiEye aria-hidden="true" />{" "}
          <span className="sr-only xl:not-sr-only">Vista previa</span>
        </Button>
      </nav>

      <div className="flex min-w-0 items-center gap-3 px-6">
        <FiFileText
          aria-hidden="true"
          className="text-muted-foreground"
          size={22}
        />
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
            <strong className="max-w-[32vw] truncate text-sm font-medium">
              Sin nota abierta
            </strong>
          )}
        </div>
      </div>

      <div className="ml-auto flex items-center gap-3 px-4">
        {hasDocument && (
          <>
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {hasPendingChanges ? "Cambios pendientes" : "Todo guardado"}
            </span>
            {hasPendingChanges && (
              <span className="hidden max-w-24 text-[10px] leading-tight text-amber-200 md:block">
                Exporta la última versión guardada
              </span>
            )}
            <label className="sr-only" htmlFor="export-format">
              Formato de exportación
            </label>
            <select
              className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              disabled={!hasDocument || saving}
              id="export-format"
              onChange={(event) =>
                onExportFormatChange(event.target.value as ExportFormat)
              }
              value={exportFormat}
            >
              <option value="html">HTML</option>
              <option value="markdown">Markdown</option>
              <option value="pdf">PDF</option>
            </select>
            <Button
              aria-label={`Exportar como ${exportFormat.toUpperCase()}`}
              disabled={!hasDocument || saving}
              onClick={onExport}
              title={
                hasPendingChanges
                  ? "Exportará la última versión guardada; hay cambios pendientes."
                  : "Exportar la última versión guardada."
              }
              variant="secondary"
            >
              <FiDownload aria-hidden="true" size={16} />
              <span className="hidden lg:inline">Exportar</span>
            </Button>
            <Button
              aria-label="Ver historial de versiones"
              onClick={onOpenHistory}
              size="icon"
              title="Historial de versiones"
              variant="ghost"
            >
              <FiClock aria-hidden="true" size={18} />
            </Button>
            <Button
              aria-label="Eliminar nota"
              className="text-red-500 hover:bg-red-500/10 hover:text-red-400"
              onClick={onDelete}
              size="icon"
              variant="ghost"
            >
              <FiTrash2 aria-hidden="true" size={19} />
            </Button>
          </>
        )}
        <Button
          disabled={!hasDocument || saving}
          onClick={onSave}
          title="Crea una revisión cuando cambia el título o el contenido."
        >
          <FiSave aria-hidden="true" size={16} />
          {saving ? "Guardando…" : "Guardar versión"}
        </Button>
      </div>
    </header>
  );
}
