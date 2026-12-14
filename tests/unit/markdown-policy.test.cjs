const { renderMarkdown } = require("@/lib/markdown-renderer");
const { captureOutput, elements, content } = require("../support/markdown-test-helpers.cjs");

test("T-06 muestra el HTML literal como texto y desactiva destinos no permitidos", () => {
  const literalHtml = [
    '<script>window.__T06 = "HTML literal";</script>',
    "",
    '<img src="x" onerror="window.__T06 = true">',
    "",
    '<a href="https://example.com/html-literal">Enlace escrito como HTML</a>',
  ].join("\n");
  const markdown = [
    "# Política de destinos",
    "",
    literalHtml,
    "",
    "[Ruta relativa no permitida](/apuntes)",
    "",
    "[Correo no permitido](mailto:demo@example.com)",
    "",
    "[JavaScript no permitido](javascript:alert(1))",
    "",
    "[Datos no permitidos](data:text/plain,borrador)",
    "",
    "[HTTP permitido](http://example.com/permitido)",
    "",
    "[HTTPS permitido](https://example.com/permitido)",
  ].join("\n");

  const html = renderMarkdown(markdown);
  const tree = captureOutput("T-06", markdown, html);
  const visibleText = content(tree);

  expect(elements(tree, "script")).toHaveLength(0);
  expect(elements(tree, "img")).toHaveLength(0);
  expect(visibleText).toContain('<script>window.__T06 = "HTML literal";</script>');
  expect(visibleText).toContain('<img src="x" onerror="window.__T06 = true">');
  expect(visibleText).toContain('<a href="https://example.com/html-literal">Enlace escrito como HTML</a>');
  expect(html).toContain("&lt;script&gt;");

  const links = elements(tree, "a");
  expect(links.map((link) => ({
    text: content(link),
    href: link.attribs.href,
  }))).toEqual([
    { text: "HTTP permitido", href: "http://example.com/permitido" },
    { text: "HTTPS permitido", href: "https://example.com/permitido" },
  ]);
  for (const label of [
    "Ruta relativa no permitida",
    "Correo no permitido",
    "JavaScript no permitido",
    "Datos no permitidos",
  ]) {
    expect(visibleText).toContain(label);
  }
  // Las etiquetas de estos dos vínculos permanecen como texto sin href.
  const inactiveSpans = elements(tree, "span").map(content);
  expect(inactiveSpans).toEqual(expect.arrayContaining([
    "Ruta relativa no permitida",
    "Correo no permitido",
  ]));
});
