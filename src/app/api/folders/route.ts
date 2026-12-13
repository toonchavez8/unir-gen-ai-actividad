import { randomUUID } from "node:crypto";
import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { folders } from "@/lib/db/schema";
import { withEditorAuth } from "@/lib/editor-auth";

export const GET = withEditorAuth(async function GET() {
  const db = await getDb();
  const rows = await db.select().from(folders).orderBy(asc(folders.name)).all();
  return NextResponse.json(rows, { headers: { "Cache-Control": "no-store" } });
});

export const POST = withEditorAuth(async function POST(request: Request) {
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

  const { name, parentId } = payload as { name?: unknown; parentId?: unknown };
  const trimmedName = typeof name === "string" ? name.trim() : "";
  const normalizedParentId = parentId === undefined ? null : parentId;

  if (!trimmedName) {
    return NextResponse.json(
      { error: "El nombre de la carpeta no puede estar vacío." },
      { status: 400 },
    );
  }

  if (normalizedParentId !== null && typeof normalizedParentId !== "string") {
    return NextResponse.json(
      { error: "La carpeta padre no es válida." },
      { status: 400 },
    );
  }

  const db = await getDb();

  if (typeof normalizedParentId === "string") {
    const [parent] = await db
      .select({ id: folders.id })
      .from(folders)
      .where(eq(folders.id, normalizedParentId))
      .limit(1);

    if (!parent) {
      return NextResponse.json(
        { error: "La carpeta padre no existe." },
        { status: 404 },
      );
    }
  }

  const folder = {
    id: randomUUID(),
    name: trimmedName,
    parentId: normalizedParentId,
    createdAt: new Date(),
  };

  await db.insert(folders).values(folder).run();
  return NextResponse.json(folder, { status: 201 });
});
