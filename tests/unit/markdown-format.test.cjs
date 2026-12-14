const { renderMarkdown } = require("@/lib/markdown-renderer");
const { captureOutput, elements, content } = require("../support/markdown-test-helpers.cjs");

test("T-05 renderiza el formato admitido y conserva legible el código desconocido", () => {
  const javascript = "const mensaje = 'Versión 1';\nconsole.log(mensaje);\n";
  const unknownCode = 'if (a < b) {\n  imprimir("Código legible & completo");\n}\n';
  const markdown = [
    "# Versión 1",
    "",
    "- Apunte uno",
    "- Apunte dos",
    "",
    "[Referencia HTTP](http://example.com/apuntes)",
    "",
    "[Referencia HTTPS](https://example.com/lecturas)",
    "",
    "~~~javascript",
    javascript.trimEnd(),
    "~~~",
    "",
    "~~~lenguaje-desconocido",
    unknownCode.trimEnd(),
    "~~~",
  ].join("\n");

  const html = renderMarkdown(markdown);
  const tree = captureOutput("T-05", markdown, html);

  const headings = elements(tree, "h1");
  expect(headings).toHaveLength(1);
  expect(content(headings[0])).toBe("Versión 1");
  const lists = elements(tree, "ul");
  expect(lists).toHaveLength(1);
  expect(elements(lists[0], "li").map(content)).toEqual(["Apunte uno", "Apunte dos"]);

  const links = elements(tree, "a");
  expect(links.map((link) => ({
    text: content(link),
    href: link.attribs.href,
  }))).toEqual([
    { text: "Referencia HTTP", href: "http://example.com/apuntes" },
    { text: "Referencia HTTPS", href: "https://example.com/lecturas" },
  ]);
  for (const link of links) {
    expect(link.attribs.target).toBe("_blank");
    expect(link.attribs.rel.split(/\s+/)).toEqual(expect.arrayContaining(["noopener", "noreferrer"]));
  }

  const blocks = elements(tree, "pre");
  expect(blocks).toHaveLength(2);
  const highlighted = elements(blocks[0], "code");
  expect(highlighted).toHaveLength(1);
  expect(highlighted[0].attribs.class.split(/\s+/)).toEqual(
    expect.arrayContaining(["language-javascript", "hljs"]),
  );
  expect(content(highlighted[0])).toBe(javascript);
  const keywordSpans = elements(highlighted[0], "span").filter((span) =>
    (span.attribs.class ?? "").split(/\s+/).includes("hljs-keyword"),
  );
  expect(keywordSpans.map(content)).toContain("const");

  const unhighlighted = elements(blocks[1], "code");
  expect(unhighlighted).toHaveLength(1);
  expect(content(unhighlighted[0])).toBe(unknownCode);
  expect(elements(unhighlighted[0], "span")).toHaveLength(0);
  expect(html).toContain("a &lt; b");
  expect(html).toContain("&amp;");
});
