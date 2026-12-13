import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { documents } from "@/lib/db/schema";
import {
  createHtmlExport,
  createMarkdownExport,
  makeContentDisposition,
} from "@/lib/document-export";
import { withEditorAuth } from "@/lib/editor-auth";
import { renderMarkdown } from "@/lib/markdown-renderer";
import type { ExportFormat } from "@/types/document";

type ExportRouteContext = {
  params: Promise<{ id: string }>;
};

function isExportFormat(value: string | null): value is ExportFormat {
  return value === "html" || value === "markdown" || value === "pdf";
}

function exportHeaders(
  title: string,
  format: ExportFormat,
  contentType: string,
) {
  return {
    "Cache-Control": "no-store",
    ...(format === "pdf"
      ? {}
      : { "Content-Disposition": makeContentDisposition(title, format) }),
    "Content-Type": contentType,
    "X-Content-Type-Options": "nosniff",
  };
}

export const GET = withEditorAuth(async function GET(
  request: Request,
  context: ExportRouteContext,
) {
  const format = new URL(request.url).searchParams.get("format");
  if (!isExportFormat(format)) {
    return Response.json(
      { error: "Formato de exportación no válido." },
      { status: 400 },
    );
  }

  const { id } = await context.params;
  const db = await getDb();

  try {
    const [document] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1);

    if (!document) {
      return Response.json(
        { error: "No se encontró la nota." },
        { status: 404 },
      );
    }

    if (format === "markdown") {
      return new Response(createMarkdownExport(document.title, document.body), {
        headers: exportHeaders(
          document.title,
          format,
          "text/markdown; charset=utf-8",
        ),
      });
    }

    const renderedBody = renderMarkdown(document.body);
    const html = createHtmlExport(
      document.title,
      renderedBody,
      format === "pdf",
    );
    return new Response(html, {
      headers: exportHeaders(
        document.title,
        format,
        "text/html; charset=utf-8",
      ),
    });
  } catch {
    return Response.json(
      { error: "No se pudo exportar la nota." },
      { status: 500 },
    );
  }
});
