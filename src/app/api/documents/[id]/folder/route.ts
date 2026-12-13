import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { documents, folders } from "@/lib/db/schema";
import { withEditorAuth } from "@/lib/editor-auth";

type DocumentFolderRouteContext = { params: Promise<{ id: string }> };

export const PATCH = withEditorAuth(async function PATCH(
  request: Request,
  context: DocumentFolderRouteContext,
) {
  const { id } = await context.params;
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la solicitud no es válido." },
      { status: 400 },
    );
  }

  if (!payload || typeof payload !== "object" || !("folderId" in payload)) {
    return NextResponse.json(
      { error: "Indica la carpeta de destino." },
      { status: 400 },
    );
  }

  const { folderId } = payload as { folderId?: unknown };
  if (folderId !== null && typeof folderId !== "string") {
    return NextResponse.json(
      { error: "La carpeta de destino no es válida." },
      { status: 400 },
    );
  }

  const db = await getDb();

  if (typeof folderId === "string") {
    const [folder] = await db
      .select({ id: folders.id })
      .from(folders)
      .where(eq(folders.id, folderId))
      .limit(1);

    if (!folder) {
      return NextResponse.json(
        { error: "La carpeta de destino no existe." },
        { status: 404 },
      );
    }
  }

  const [document] = await db
    .update(documents)
    .set({ folderId })
    .where(eq(documents.id, id))
    .returning();

  if (!document) {
    return NextResponse.json(
      { error: "No se encontró la nota." },
      { status: 404 },
    );
  }

  return NextResponse.json(document);
});
