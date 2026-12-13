import { type NextRequest, NextResponse } from "next/server";
import { getEditorAuthError, preventEditorCaching } from "@/lib/editor-auth";

export function proxy(request: NextRequest) {
  return (
    getEditorAuthError(request) ?? preventEditorCaching(NextResponse.next())
  );
}

export const config = {
  matcher: ["/((?!_next/static/|_next/image|favicon\\.ico$).*)"],
};
