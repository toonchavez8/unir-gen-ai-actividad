"use client";

import { useEffect, useRef, useState } from "react";

type MarkdownPreviewProps = {
  documentId: string | null;
  markdown: string;
};

type RenderedPreview = {
  documentId: string;
  markdown: string;
  html: string;
};

type PreviewFailure = {
  documentId: string;
  markdown: string;
};

type PreviewResponse = {
  documentId: string;
  html: string;
  requestId: number;
};

export function MarkdownPreview({
  documentId,
  markdown,
}: MarkdownPreviewProps) {
  const [renderedPreview, setRenderedPreview] =
    useState<RenderedPreview | null>(null);
  const [failedPreview, setFailedPreview] = useState<PreviewFailure | null>(
    null,
  );
  const [updating, setUpdating] = useState(false);
  const requestCounter = useRef(0);
  const latestInput = useRef({ documentId, markdown });
  latestInput.current = { documentId, markdown };

  useEffect(() => {
    const requestId = ++requestCounter.current;
    const controller = new AbortController();

    if (!documentId) {
      setUpdating(false);
      return () => {
        controller.abort();
        if (requestCounter.current === requestId) requestCounter.current += 1;
      };
    }

    if (!markdown.trim()) {
      setRenderedPreview({ documentId, markdown, html: "" });
      setFailedPreview(null);
      setUpdating(false);
      return () => {
        controller.abort();
        if (requestCounter.current === requestId) requestCounter.current += 1;
      };
    }

    setFailedPreview(null);
    setUpdating(true);

    async function renderDraft(id: string) {
      try {
        const response = await fetch("/api/preview", {
          method: "POST",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ documentId: id, markdown, requestId }),
          signal: controller.signal,
        });

        if (!response.ok) throw new Error("Preview request failed");
        const result = (await response.json()) as PreviewResponse;
        const currentInput = latestInput.current;

        if (
          requestCounter.current !== requestId ||
          currentInput.documentId !== id ||
          currentInput.markdown !== markdown
        ) {
          return;
        }

        if (
          result.documentId !== id ||
          result.requestId !== requestId ||
          typeof result.html !== "string"
        ) {
          throw new Error("Preview response did not match the current draft");
        }

        setRenderedPreview({ documentId: id, markdown, html: result.html });
      } catch {
        if (controller.signal.aborted) return;

        const currentInput = latestInput.current;
        if (
          requestCounter.current === requestId &&
          currentInput.documentId === id &&
          currentInput.markdown === markdown
        ) {
          setFailedPreview({ documentId: id, markdown });
        }
      } finally {
        const currentInput = latestInput.current;
        if (
          requestCounter.current === requestId &&
          currentInput.documentId === id &&
          currentInput.markdown === markdown
        ) {
          setUpdating(false);
        }
      }
    }

    const timeoutId = window.setTimeout(() => {
      void renderDraft(documentId);
    }, 300);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
      if (requestCounter.current === requestId) requestCounter.current += 1;
    };
  }, [documentId, markdown]);

  const previewMatchesCurrentDraft =
    renderedPreview?.documentId === documentId &&
    renderedPreview.markdown === markdown;
  const failureMatchesCurrentDraft =
    failedPreview?.documentId === documentId &&
    failedPreview.markdown === markdown;

  if (!markdown.trim()) {
    return (
      <p className="text-sm text-muted-foreground">
        El contenido de la nota aparecerá aquí.
      </p>
    );
  }

  if (previewMatchesCurrentDraft && renderedPreview.html) {
    return (
      <article
        aria-label="Markdown formateado"
        className="markdown-preview"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: The preview API sanitizes the rendered Markdown on the server before returning it.
        dangerouslySetInnerHTML={{ __html: renderedPreview.html }}
      />
    );
  }

  if (failureMatchesCurrentDraft) {
    return (
      <p className="text-sm text-destructive">
        No se pudo generar la vista previa.
      </p>
    );
  }

  return (
    <p aria-live="polite" className="text-sm text-muted-foreground">
      {updating ? "Actualizando vista previa…" : "Preparando vista previa…"}
    </p>
  );
}
