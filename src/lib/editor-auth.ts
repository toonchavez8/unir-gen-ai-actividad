import { createHash, timingSafeEqual } from "node:crypto";

function isCrossOriginWrite(request: Request): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return false;

  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site" || fetchSite === "same-site") return true;

  const origin = request.headers.get("origin");
  if (origin === null) return false;

  const host = request.headers.get("host") ?? new URL(request.url).host;
  return URL.parse(origin)?.host !== host;
}

export function preventEditorCaching(response: Response): Response {
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.append("Vary", "Authorization");
  return response;
}

export function getEditorAuthError(request: Request): Response | null {
  const expectedHash = process.env.EDITOR_AUTH_SHA256;
  if (expectedHash === undefined && process.env.NODE_ENV === "development") {
    return null;
  }
  if (!expectedHash || !/^[a-f0-9]{64}$/i.test(expectedHash)) {
    return preventEditorCaching(
      new Response("El acceso al editor no está configurado.", { status: 503 }),
    );
  }

  const authorization = request.headers.get("authorization");
  const credentials = authorization?.match(
    /^Basic +([a-z0-9+/]+={0,2})$/i,
  )?.[1];
  const actualHash = credentials
    ? createHash("sha256").update(Buffer.from(credentials, "base64")).digest()
    : null;

  if (
    !actualHash ||
    !timingSafeEqual(actualHash, Buffer.from(expectedHash, "hex"))
  ) {
    return preventEditorCaching(
      new Response("Autenticación requerida.", {
        status: 401,
        headers: {
          "WWW-Authenticate": 'Basic realm="Editor Markdown", charset="UTF-8"',
        },
      }),
    );
  }

  if (isCrossOriginWrite(request)) {
    return preventEditorCaching(
      new Response("Origen de la solicitud no permitido.", { status: 403 }),
    );
  }

  return null;
}

export function withEditorAuth<Context>(
  handler: (request: Request, context: Context) => Response | Promise<Response>,
) {
  return async (request: Request, context: Context) => {
    const denied = getEditorAuthError(request);
    if (denied) return denied;

    return preventEditorCaching(await handler(request, context));
  };
}
