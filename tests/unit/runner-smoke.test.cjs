const { makeExportFilename } = require("@/lib/document-export");

describe("smoke de Jest", () => {
  test("descubre la prueba y ejecuta una función TypeScript del proyecto", () => {
    expect(makeExportFilename("Mi nota", "html")).toBe("Mi-nota.html");
  });
});
