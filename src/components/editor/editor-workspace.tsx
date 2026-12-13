import { Button } from "@/components/ui/button";
import { FiEdit3, FiEye, FiFileText, FiPlus } from "react-icons/fi";

type EditorWorkspaceProps = {
  hasDocument: boolean;
  title: string;
  body: string;
  saving: boolean;
  onBodyChange: (body: string) => void;
  onCreate: () => void;
};

export function EditorWorkspace({
  hasDocument,
  title,
  body,
  saving,
  onBodyChange,
  onCreate,
}: EditorWorkspaceProps) {
  return (
    <section aria-label="Editor y vista previa" className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-2">
      <section aria-labelledby="markdown-heading" className="flex min-h-0 min-w-0 flex-col border-b border-border bg-background md:border-b-0 md:border-r">
        <div className="flex min-h-12 items-center justify-between border-b border-border px-4">
          <h2 id="markdown-heading" className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Markdown</h2>
            <span className="flex items-center gap-1.5 text-[10px] tracking-widest text-muted-foreground"><FiEdit3 aria-hidden="true" /> EDITOR</span>
        </div>
        {hasDocument ? (
          <textarea
            aria-label="Contenido Markdown de la nota"
            className="min-h-0 flex-1 resize-none border-0 bg-transparent p-4 font-mono text-sm leading-7 text-foreground outline-none"
            disabled={saving}
            onChange={(event) => onBodyChange(event.target.value)}
            value={body}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <span className="grid size-14 place-items-center rounded-xl border border-border text-primary" aria-hidden="true"><FiFileText size={22} /></span>
            <h2 className="mt-5 text-xl font-semibold">Tu espacio para escribir</h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">Abre una nota de la biblioteca o crea una nueva para comenzar.</p>
            <Button className="mt-5" onClick={onCreate}>
              <FiPlus aria-hidden="true" /> Nueva nota
            </Button>
          </div>
        )}
      </section>

      <section aria-labelledby="preview-heading" className="flex min-h-0 min-w-0 flex-col bg-preview">
        <div className="flex min-h-12 items-center justify-between border-b border-border px-4">
          <h2 id="preview-heading" className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Preview</h2>
          <span className="flex items-center gap-1.5 text-[10px] tracking-widest text-muted-foreground"><FiEye aria-hidden="true" /> VISTA PREVIA</span>
        </div>
        {hasDocument ? (
          <div className="flex-1 overflow-auto p-6 font-serif leading-7 text-foreground">
            <h1 className="mb-5 text-3xl font-bold leading-tight">{title}</h1>
            {body ? (
              <pre className="whitespace-pre-wrap break-words font-mono text-sm">{body}</pre>
            ) : (
              <p className="text-muted-foreground">El contenido de la nota aparecerá aquí.</p>
            )}
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-muted-foreground">
            <FiEye aria-hidden="true" size={24} />
            <p className="mt-3 text-sm">La vista previa aparecerá aquí.</p>
          </div>
        )}
      </section>
    </section>
  );
}
