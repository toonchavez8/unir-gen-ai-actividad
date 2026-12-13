import type { ExportFormat } from "@/types/document";

const printableStyles = `
  :root { color-scheme: light; font-family: Arial, Helvetica, sans-serif; color: #202124; background: #fff; }
  body { margin: 0; padding: 2.5rem; }
  main { max-width: 850px; margin: 0 auto; }
  h1, h2, h3, h4, h5, h6 { line-height: 1.25; margin: 1.5em 0 0.55em; }
  h1 { margin-top: 0; font-size: 2rem; }
  p, ul, ol, blockquote, pre { margin: 1rem 0; line-height: 1.7; }
  ul, ol { padding-left: 1.6rem; }
  a { color: #a94738; text-underline-offset: .2em; }
  blockquote { border-left: 3px solid #a94738; margin-left: 0; padding: .5rem 1rem; color: #555; background: #f5f5f5; }
  pre { overflow-wrap: anywhere; white-space: pre-wrap; border: 1px solid #ddd; border-radius: 6px; background: #f4f4f5; padding: 1rem; }
  code { font-family: Consolas, Monaco, monospace; font-size: .9em; }
  :not(pre) > code { border-radius: 3px; padding: .1rem .3rem; background: #eee; }
  .hljs-keyword, .hljs-literal { color: #7c3aed; }
  .hljs-string, .hljs-template-variable { color: #15803d; }
  .hljs-number { color: #c2410c; }
  .hljs-comment { color: #64748b; font-style: italic; }
  .hljs-title, .hljs-function { color: #1d4ed8; }
  .hljs-built_in, .hljs-type { color: #0e7490; }
  .screen-tools { display: flex; align-items: center; gap: 1rem; margin-bottom: 2rem; color: #555; font-size: .9rem; }
  .screen-tools button { border: 0; border-radius: 5px; background: #a94738; color: white; cursor: pointer; padding: .65rem 1rem; font: inherit; }
  @media print {
    body { padding: 0; }
    .screen-tools { display: none !important; }
    a { color: inherit; text-decoration: none; }
    pre, blockquote { break-inside: avoid; }
  }
`;

function escapeHtml(value: string): string {
  const entities: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  return value.replace(/[&<>"']/g, (character) => entities[character]);
}

function escapeMarkdownHeading(value: string): string {
  return value
    .replace(/[\r\n]+/g, " ")
    .replace(/([\\`*_{}[\]()#+\-.!|>])/g, "\\$1");
}

export function makeExportFilename(
  title: string,
  format: ExportFormat,
): string {
  const cleanTitle = title
    .replace(/[<>:"/\\|?*]|\p{Cc}/gu, (character) =>
      character.charCodeAt(0) <= 0x7f ? " " : character,
    )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
  const base = cleanTitle || "nota";
  const asciiBase =
    base
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "nota";

  return `${asciiBase}.${format === "markdown" ? "md" : format}`;
}

export function makeContentDisposition(
  title: string,
  format: ExportFormat,
): string {
  const extension = format === "markdown" ? "md" : format;
  const fallbackFilename = makeExportFilename(title, format);
  const safeTitle = title.replace(/[\r\n]/g, " ").trim() || "nota";
  const utf8Filename = encodeURIComponent(`${safeTitle}.${extension}`).replace(
    /[!'()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );

  return `attachment; filename="${fallbackFilename}"; filename*=UTF-8''${utf8Filename}`;
}

export function createMarkdownExport(title: string, body: string): string {
  return `# ${escapeMarkdownHeading(title)}\n\n${body}`;
}

export function createHtmlExport(
  title: string,
  renderedBody: string,
  forPrint = false,
): string {
  const escapedTitle = escapeHtml(title);
  const printTools = forPrint
    ? `<aside class="screen-tools"><button type="button" onclick="window.print()">Imprimir / Guardar como PDF</button><span>En el diálogo del navegador, selecciona “Guardar como PDF”.</span></aside>`
    : "";
  const autoPrint = forPrint
    ? `<script>window.addEventListener("load", function () { window.setTimeout(function () { window.print(); }, 250); });</script>`
    : "";

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="referrer" content="no-referrer">
    <title>${escapedTitle}</title>
    <style>${printableStyles}</style>
  </head>
  <body>
    <main>
      ${printTools}
      <h1>${escapedTitle}</h1>
      <article>${renderedBody}</article>
    </main>
    ${autoPrint}
  </body>
</html>`;
}
