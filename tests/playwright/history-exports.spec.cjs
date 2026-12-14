const fs = require("node:fs/promises");
const {
  test, expect, bodyInput, titleInput, openEditor, createNote,
  saveFromEditor, saveCaseDownload,
} = require("./fixtures.cjs");
const { readDocumentState } = require("../support/http-test-helpers.cjs");

// page.pdf() genera el archivo desde la página imprimible de Chromium.
test.use({ headless: true });

test("T-16 consulta una revisión y exporta HTML, Markdown y PDF de la última guardada", async ({ page, context, app }, testInfo) => {
  await openEditor(page, app);
  const firstTitle = "T-16 Versión 1";
  const firstBody = "# Versión 1\n\nContenido de la primera versión guardada.";
  let saved = await createNote(page, firstTitle, firstBody);
  const savedTitle = "T-16 Versión 2";
  const savedBody = "# Versión 2\n\n**Contenido exclusivo de la última versión guardada.**";
  await titleInput(page).fill(savedTitle);
  await bodyInput(page).fill(savedBody);
  saved = await saveFromEditor(page, saved.id);
  const before = await readDocumentState(app, saved.id);
  const previousRevision = before.revisions.find((revision) => revision.body === firstBody);
  expect(previousRevision).toBeDefined();
  const draftTitle = "T-16 Borrador sin guardar";
  const draftBody = "# Borrador sin guardar\n\nTexto exclusivo del borrador pendiente.";
  await titleInput(page).fill(draftTitle);
  await bodyInput(page).fill(draftBody);
  await expect(page.getByText("Cambios pendientes", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Ver historial de versiones", exact: true }).click();
  const history = page.getByRole("dialog", { name: "Historial de versiones", exact: true });
  await expect(history).toBeVisible();
  const revisionButton = history.getByRole("complementary")
    .getByRole("button", { name: new RegExp(`^Versión ${previousRevision.version}\\b`) });
  await revisionButton.click();
  await expect(revisionButton).toHaveAttribute("aria-pressed", "true");
  await expect(history.getByRole("heading", { name: firstTitle, exact: true })).toBeVisible();
  await expect(history.locator("pre")).toHaveText(firstBody);
  await expect(history.locator("time")).toHaveAttribute("datetime", new Date(previousRevision.created_at).toISOString());
  await expect(history.getByRole("textbox")).toHaveCount(0);
  await history.getByRole("button", { name: "Cerrar historial", exact: true }).click();
  await expect(history).toBeHidden();
  await expect(titleInput(page)).toHaveValue(draftTitle);
  await expect(bodyInput(page)).toHaveValue(draftBody);

  const format = page.getByRole("combobox", { name: "Formato de exportación", exact: true });
  for (const value of ["html", "markdown"]) {
    await format.selectOption(value);
    const downloadEvent = page.waitForEvent("download");
    await page.getByRole("button", { name: `Exportar como ${value.toUpperCase()}`, exact: true }).click();
    const download = await downloadEvent;
    expect(download.suggestedFilename()).toMatch(value === "html" ? /\.html$/i : /\.md$/i);
    const destination = await saveCaseDownload(download, "T-16", testInfo);
    const contents = await fs.readFile(destination, "utf8");
    expect(contents).not.toContain(firstTitle);
    expect(contents).not.toContain("Borrador sin guardar");
    expect(contents).not.toContain("Texto exclusivo del borrador pendiente.");
    if (value === "html") {
      expect(contents).toContain(savedTitle);
      expect(contents).toContain(`<title>${savedTitle}</title>`);
      expect(contents).toContain("<h1>Versión 2</h1>");
      expect(contents).toContain("<strong>Contenido exclusivo de la última versión guardada.</strong>");
    } else {
      // El exportador escapa el guion del título Markdown.
      expect(contents).toBe(`# T\\-16 Versión 2\n\n${savedBody}`);
    }
  }

  // Observa la llamada a imprimir para evitar el diálogo nativo en la automatización.
  await context.addInitScript(() => {
    window.__activity02PrintCalls = 0;
    window.print = () => { window.__activity02PrintCalls += 1; };
  });
  await format.selectOption("pdf");
  const printableEvent = context.waitForEvent("page");
  await page.getByRole("button", { name: "Exportar como PDF", exact: true }).click();
  const printable = await printableEvent;
  try {
    await printable.waitForURL((url) =>
      url.pathname === `/api/documents/${saved.id}/export` && url.searchParams.get("format") === "pdf",
    );
    await expect(printable.getByRole("heading", { name: savedTitle, exact: true })).toBeVisible();
    await expect(printable.locator("article")).toContainText("Contenido exclusivo de la última versión guardada.");
    await expect(printable.locator("body")).not.toContainText("Borrador sin guardar");
    await expect(printable.locator("body")).not.toContainText("Texto exclusivo del borrador pendiente.");
    await expect(printable.locator("body")).not.toContainText(firstTitle);
    await expect.poll(() => printable.evaluate(() => window.__activity02PrintCalls)).toBeGreaterThan(0);
    const printHtmlPath = testInfo.outputPath("downloads", "T-16-pagina-imprimible.html");
    await fs.writeFile(printHtmlPath, await printable.content(), "utf8");
    await testInfo.attach("T-16-pagina-imprimible", { path: printHtmlPath, contentType: "text/html" });
    const printScreenshot = testInfo.outputPath("T-16-pagina-imprimible.png");
    await printable.screenshot({ path: printScreenshot, fullPage: true });
    await testInfo.attach("T-16-vista-imprimible", { path: printScreenshot, contentType: "image/png" });
    const pdfPath = testInfo.outputPath("downloads", "T-16-version-2.pdf");
    const pdf = await printable.pdf({ path: pdfPath, format: "A4", printBackground: true });
    expect(pdf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    await testInfo.attach("T-16-PDF-generado", { path: pdfPath, contentType: "application/pdf" });
  } finally {
    await printable.close();
  }

  await expect(titleInput(page)).toHaveValue(draftTitle);
  await expect(bodyInput(page)).toHaveValue(draftBody);
  await expect(page.getByText("Cambios pendientes", { exact: true })).toBeVisible();
  expect(await readDocumentState(app, saved.id)).toEqual(before);
});
