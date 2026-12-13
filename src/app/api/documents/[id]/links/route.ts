import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { documentLinks, documents } from "@/lib/db/schema";
import { withEditorAuth } from "@/lib/editor-auth";

type DocumentLinksRouteContext = { params: Promise<{ id: string }> };

export const POST = withEditorAuth(async function POST(
  request: Request,
  context: DocumentLinksRouteContext,
) {
  const { id: sourceId } = await context.params;
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la solicitud no es válido." },
      { status: 400 },
    );
  }

  if (!payload || typeof payload !== "object") {
    return NextResponse.json(
      { error: "El cuerpo de la solicitud no es válido." },
      { status: 400 },
    );
  }

  const { targetId } = payload as { targetId?: unknown };
  if (typeof targetId !== "string" || !targetId.trim()) {
    return NextResponse.json(
      { error: "Indica una nota de destino válida." },
      { status: 400 },
    );
  }

  const normalizedTargetId = targetId.trim();
  const db = await getDb();
  const result = db.transaction((tx) => {
    const source = tx
      .select({ id: documents.id })
      .from(documents)
      .where(eq(documents.id, sourceId))
      .get();

    if (!source) return { error: "La nota de origen no existe.", status: 404 };
    if (sourceId === normalizedTargetId) {
      return {
        error: "Una nota no puede vincularse consigo misma.",
        status: 400,
      };
    }

    const target = tx
      .select({ id: documents.id, title: documents.title })
      .from(documents)
      .where(eq(documents.id, normalizedTargetId))
      .get();

    if (!target) return { error: "La nota de destino no existe.", status: 404 };

    const existingLink = tx
      .select({ sourceId: documentLinks.sourceId })
      .from(documentLinks)
      .where(
        and(
          eq(documentLinks.sourceId, sourceId),
          eq(documentLinks.targetId, normalizedTargetId),
        ),
      )
      .get();

    if (existingLink) {
      return { error: "Ese vínculo ya existe.", status: 409 };
    }

    tx.insert(documentLinks)
      .values({ sourceId, targetId: normalizedTargetId })
      .run();

    return { targetId: target.id, targetTitle: target.title };
  });

  if ("error" in result) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json(result, { status: 201 });
});
