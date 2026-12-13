import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { documents, folders } from "@/lib/db/schema";
import { withEditorAuth } from "@/lib/editor-auth";

type FolderRouteContext = { params: Promise<{ id: string }> };

export const PATCH = withEditorAuth(async function PATCH(
  request: Request,
  context: FolderRouteContext,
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

  if (!payload || typeof payload !== "object" || !("parentId" in payload)) {
    return NextResponse.json(
      { error: "Indica la carpeta de destino." },
      { status: 400 },
    );
  }

  const { parentId } = payload as { parentId?: unknown };
  if (parentId !== null && typeof parentId !== "string") {
    return NextResponse.json(
      { error: "La carpeta de destino no es válida." },
      { status: 400 },
    );
  }

  const db = await getDb();
  const allFolders = await db.select().from(folders).all();
  const folder = allFolders.find((item) => item.id === id);
  if (!folder) {
    return NextResponse.json(
      { error: "No se encontró la carpeta." },
      { status: 404 },
    );
  }

  if (parentId === id) {
    return NextResponse.json(
      { error: "Una carpeta no puede contenerse a sí misma." },
      { status: 400 },
    );
  }

  if (typeof parentId === "string") {
    if (!allFolders.some((item) => item.id === parentId)) {
      return NextResponse.json(
        { error: "La carpeta de destino no existe." },
        { status: 404 },
      );
    }

    const descendants = new Set<string>();
    const visited = new Set<string>([id]);
    let frontier = [id];
    while (frontier.length > 0) {
      const currentParents = frontier;
      frontier = allFolders
        .filter(
          (item) =>
            item.parentId !== null &&
            currentParents.includes(item.parentId) &&
            !visited.has(item.id),
        )
        .map((item) => item.id);
      for (const childId of frontier) {
        descendants.add(childId);
        visited.add(childId);
      }
    }

    if (descendants.has(parentId)) {
      return NextResponse.json(
        {
          error:
            "No puedes mover una carpeta dentro de una de sus subcarpetas.",
        },
        { status: 400 },
      );
    }
  }

  const [updatedFolder] = await db
    .update(folders)
    .set({ parentId })
    .where(eq(folders.id, id))
    .returning();

  return NextResponse.json(updatedFolder);
});

export const DELETE = withEditorAuth(async function DELETE(
  _request: Request,
  context: FolderRouteContext,
) {
  const { id } = await context.params;
  const db = await getDb();
  const folder = db.transaction((tx) => {
    const currentFolder = tx
      .select()
      .from(folders)
      .where(eq(folders.id, id))
      .get();
    if (!currentFolder) return null;

    tx.update(documents)
      .set({ folderId: currentFolder.parentId })
      .where(eq(documents.folderId, id))
      .run();

    tx.update(folders)
      .set({ parentId: currentFolder.parentId })
      .where(eq(folders.parentId, id))
      .run();

    tx.delete(folders).where(eq(folders.id, id)).run();
    return currentFolder;
  });

  if (!folder) {
    return NextResponse.json(
      { error: "No se encontró la carpeta." },
      { status: 404 },
    );
  }

  return NextResponse.json({ id: folder.id, parentId: folder.parentId });
});
