import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { documentRevisions, documents } from "@/lib/db/schema";
import { withEditorAuth } from "@/lib/editor-auth";

type RevisionRouteContext = {
  params: Promise<{ id: string }>;
};

export const GET = withEditorAuth(async function GET(
  _request: Request,
  context: RevisionRouteContext,
) {
  const { id } = await context.params;
  const db = await getDb();
  const [document] = await db
    .select({ id: documents.id })
    .from(documents)
    .where(eq(documents.id, id))
    .limit(1);

  if (!document) {
    return NextResponse.json(
      { error: "No se encontró la nota." },
      { status: 404 },
    );
  }

  const revisions = await db
    .select()
    .from(documentRevisions)
    .where(eq(documentRevisions.documentId, id))
    .orderBy(desc(documentRevisions.version))
    .limit(3);

  return NextResponse.json(revisions, {
    headers: { "Cache-Control": "no-store" },
  });
});
