import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { documents } from "@/lib/db/schema";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/documents/[id]">,
) {
  const { id } = await context.params;
  const [document] = await db
    .select()
    .from(documents)
    .where(eq(documents.id, id))
    .limit(1);

  if (!document) {
    return NextResponse.json({ error: "No se encontro la nota." }, { status: 404 });
  }

  return NextResponse.json(document);
}

export async function PUT(
  request: Request,
  context: RouteContext<"/api/documents/[id]">,
) {
  const { id } = await context.params;
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "El cuerpo de la solicitud no es valido." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object") {
    return NextResponse.json({ error: "El cuerpo de la solicitud no es valido." }, { status: 400 });
  }

  const { title, body } = payload as { title?: unknown; body?: unknown };

  if (typeof title !== "string" || !title.trim()) {
    return NextResponse.json({ error: "El titulo no puede estar vacio." }, { status: 400 });
  }

  if (typeof body !== "string") {
    return NextResponse.json({ error: "El contenido de la nota no es válido." }, { status: 400 });
  }

  const [currentDocument] = await db
    .select()
    .from(documents)
    .where(eq(documents.id, id))
    .limit(1);

  if (!currentDocument) {
    return NextResponse.json({ error: "No se encontro la nota." }, { status: 404 });
  }

  if (currentDocument.title === title && currentDocument.body === body) {
    return NextResponse.json(currentDocument);
  }

  const [updatedDocument] = await db
    .update(documents)
    .set({ title, body, updatedAt: new Date() })
    .where(eq(documents.id, id))
    .returning();

  if (!updatedDocument) {
    return NextResponse.json({ error: "No se encontro la nota." }, { status: 404 });
  }

  return NextResponse.json(updatedDocument);
}

export async function DELETE(
  _request: Request,
  context: RouteContext<"/api/documents/[id]">,
) {
  const { id } = await context.params;
  const [deletedDocument] = await db
    .delete(documents)
    .where(eq(documents.id, id))
    .returning({ id: documents.id });

  if (!deletedDocument) {
    return NextResponse.json({ error: "No se encontro la nota." }, { status: 404 });
  }

  return new Response(null, { status: 204 });
}
