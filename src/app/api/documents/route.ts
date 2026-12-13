import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { documentRevisions, documents } from "@/lib/db/schema";
import { withEditorAuth } from "@/lib/editor-auth";

export const GET = withEditorAuth(async function GET() {
  const db = await getDb();
  const rows = await db.select().from(documents).all();

  if (rows.length < 2) {
    return NextResponse.json(rows);
  }

  const mostRecentlyUpdated = rows.reduce((latest, current) =>
    current.updatedAt > latest.updatedAt ? current : latest,
  );

  const remaining = rows
    .filter((document) => document.id !== mostRecentlyUpdated.id)
    .sort((a, b) => a.title.localeCompare(b.title, "es"));

  return NextResponse.json([mostRecentlyUpdated, ...remaining]);
});

export const POST = withEditorAuth(async function POST() {
  const now = new Date();

  const db = await getDb();
  const document = db.transaction((tx) => {
    const existingTitles = tx
      .select({ title: documents.title })
      .from(documents)
      .all();

    const usedNumbers = existingTitles.flatMap(({ title }) => {
      const match = /^Sin título (\d+)$/.exec(title);
      return match ? [Number(match[1])] : [];
    });

    const nextNumber = Math.max(0, ...usedNumbers) + 1;
    const newDocument = {
      id: randomUUID(),
      title: `Sin título ${nextNumber}`,
      body: "",
      folderId: null,
      createdAt: now,
      updatedAt: now,
    };

    tx.insert(documents).values(newDocument).run();
    tx.insert(documentRevisions)
      .values({
        documentId: newDocument.id,
        version: 1,
        title: newDocument.title,
        body: newDocument.body,
        createdAt: now,
      })
      .run();
    return newDocument;
  });

  return NextResponse.json(document, { status: 201 });
});
