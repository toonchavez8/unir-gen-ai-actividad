import { withEditorAuth } from "@/lib/editor-auth";
import { renderMarkdown } from "@/lib/markdown-renderer";

type PreviewRequest = {
  documentId: string;
  markdown: string;
  requestId: number;
};

function isPreviewRequest(value: unknown): value is PreviewRequest {
  if (typeof value !== "object" || value === null) return false;

  const body = value as Record<string, unknown>;
  return (
    typeof body.documentId === "string" &&
    body.documentId.trim().length > 0 &&
    typeof body.markdown === "string" &&
    typeof body.requestId === "number" &&
    Number.isSafeInteger(body.requestId) &&
    body.requestId > 0
  );
}

export const POST = withEditorAuth(async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "El cuerpo de la solicitud no es JSON válido." },
      { status: 400 },
    );
  }

  if (!isPreviewRequest(body)) {
    return Response.json(
      { error: "La solicitud de previsualización no es válida." },
      { status: 400 },
    );
  }

  try {
    const html = renderMarkdown(body.markdown);
    return Response.json(
      {
        documentId: body.documentId,
        html,
        requestId: body.requestId,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { error: "No se pudo generar la vista previa." },
      { status: 500 },
    );
  }
});
