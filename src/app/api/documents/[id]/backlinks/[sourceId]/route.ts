import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { documentLinks } from "@/lib/db/schema";
import { withEditorAuth } from "@/lib/editor-auth";

type BacklinkRouteContext = {
  params: Promise<{ id: string; sourceId: string }>;
};

export const DELETE = withEditorAuth(async function DELETE(
  _request: Request,
  context: BacklinkRouteContext,
) {
  const { id: targetId, sourceId } = await context.params;
  const db = await getDb();
  const [deletedLink] = await db
    .delete(documentLinks)
    .where(
      and(
        eq(documentLinks.sourceId, sourceId),
        eq(documentLinks.targetId, targetId),
      ),
    )
    .returning({ sourceId: documentLinks.sourceId });

  if (!deletedLink) {
    return NextResponse.json(
      { error: "Ese vínculo no existe." },
      { status: 404 },
    );
  }

  return new Response(null, { status: 204 });
});
