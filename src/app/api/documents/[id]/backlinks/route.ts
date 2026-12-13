import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { documentLinks, documents } from "@/lib/db/schema";
import { withEditorAuth } from "@/lib/editor-auth";

type BacklinksRouteContext = { params: Promise<{ id: string }> };

export const GET = withEditorAuth(async function GET(
  _request: Request,
  context: BacklinksRouteContext,
) {
  const { id: targetId } = await context.params;
  const db = await getDb();
  const target = await db
    .select({ id: documents.id })
    .from(documents)
    .where(eq(documents.id, targetId))
    .get();

  if (!target) {
    return NextResponse.json({ error: "La nota no existe." }, { status: 404 });
  }

  const backlinks = await db
    .select({ sourceId: documents.id, sourceTitle: documents.title })
    .from(documentLinks)
    .innerJoin(documents, eq(documentLinks.sourceId, documents.id))
    .where(eq(documentLinks.targetId, targetId))
    .orderBy(asc(documents.title))
    .all();

  return NextResponse.json(backlinks, {
    headers: { "Cache-Control": "no-store" },
  });
});
