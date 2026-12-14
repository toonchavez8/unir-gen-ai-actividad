import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { documentRevisions, documents } from "@/lib/db/schema";
import { withEditorAuth } from "@/lib/editor-auth";

export const GET = withEditorAuth(async function GET(
  _request: Request,
  context: RouteContext<"/api/documents/[id]">,
) {
  const { id } = await context.params;
  const db = await getDb();
  const [document] = await db
    .select()
    .from(documents)
    .where(eq(documents.id, id))
    .limit(1);

  if (!document) {
    return NextResponse.json(
      { error: "No se encontro la nota." },
      { status: 404 },
    );
  }

  return NextResponse.json(document);
});

export const PUT = withEditorAuth(async function PUT(
  request: Request,
  context: RouteContext<"/api/documents/[id]">,
) {
  const { id } = await context.params;
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la solicitud no es valido." },
      { status: 400 },
    );
  }

  if (!payload || typeof payload !== "object") {
    return NextResponse.json(
      { error: "El cuerpo de la solicitud no es valido." },
      { status: 400 },
    );
  }

  const { title, body } = payload as { title?: unknown; body?: unknown };

  if (typeof title !== "string" || !title.trim()) {
    return NextResponse.json(
      { error: "El titulo no puede estar vacio." },
      { status: 400 },
    );
  }

  if (typeof body !== "string") {
    return NextResponse.json(
      { error: "El contenido de la nota no es válido." },
      { status: 400 },
    );
  }

  const now = new Date();
  const db = await getDb();
  const updatedDocument = db.transaction((tx) => {
    const currentDocument = tx
      .select()
      .from(documents)
      .where(eq(documents.id, id))
      .get();

    if (!currentDocument) return null;

    if (currentDocument.title === title && currentDocument.body === body) {
      return currentDocument;
    }

    const [latestRevision] = tx
      .select({ version: documentRevisions.version })
      .from(documentRevisions)
      .where(eq(documentRevisions.documentId, id))
      .orderBy(desc(documentRevisions.version))
      .limit(1)
      .all();

    const savedDocument = tx
      .update(documents)
      .set({ title, body, updatedAt: now })
      .where(eq(documents.id, id))
      .returning()
      .get();

    if (!savedDocument) return null;

    tx.insert(documentRevisions)
      .values({
        documentId: id,
        version: (latestRevision?.version ?? 0) + 1,
        title,
        body,
        createdAt: now,
      })
      .run();

    return savedDocument;
  });

  if (!updatedDocument) {
    return NextResponse.json(
      { error: "No se encontro la nota." },
      { status: 404 },
    );
  }

  return NextResponse.json(updatedDocument);
});

export const DELETE = withEditorAuth(async function DELETE(
  _request: Request,
  context: RouteContext<"/api/documents/[id]">,
) {
  const { id } = await context.params;
  const db = await getDb();
  const [deletedDocument] = await db
    .delete(documents)
    .where(eq(documents.id, id))
    .returning({ id: documents.id });

  if (!deletedDocument) {
    return NextResponse.json(
      { error: "No se encontro la nota." },
      { status: 404 },
    );
  }

  return new Response(null, { status: 204 });
});
