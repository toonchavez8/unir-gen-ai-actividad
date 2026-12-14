const {
  test, expect, bodyInput, titleInput, openEditor, createNote, openNote,
  saveFromEditor, isDocumentResponse,
} = require("./fixtures.cjs");
const { readDocumentState, requestJson, documentRoute } = require("../support/http-test-helpers.cjs");

test("T-13 alterna los tres modos y conserva el borrador con JavaScript resaltado", async ({ page, app }) => {
  await openEditor(page, app);
  const saved = await createNote(page, "T-13 · Versión 1", "# Versión 1 guardada");
  const before = await readDocumentState(app, saved.id);
  const draftTitle = "T-13 · Borrador sin guardar";
  const draftBody = "# Borrador sin guardar\n\n```javascript\nconst mensaje = 'Segundo texto';\n```";
  await titleInput(page).fill(draftTitle);
  await bodyInput(page).fill(draftBody);
  const modes = page.getByRole("navigation", { name: "Modo de vista", exact: true });
  const preview = page.getByRole("article", { name: "Markdown formateado", exact: true });

  await modes.getByRole("button", { name: "Editar", exact: true }).click();
  await expect(modes.getByRole("button", { name: "Editar", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(bodyInput(page)).toHaveValue(draftBody);
  await expect(preview).toHaveCount(0);

  await modes.getByRole("button", { name: "Dividida", exact: true }).click();
  await expect(modes.getByRole("button", { name: "Dividida", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(bodyInput(page)).toHaveValue(draftBody);
  await expect(preview.getByRole("heading", { name: "Borrador sin guardar", exact: true })).toBeVisible();
  const code = preview.locator("pre code.language-javascript");
  await expect(code).toHaveText("const mensaje = 'Segundo texto';\n");
  await expect(code.locator(".hljs-keyword")).toHaveText("const");
  const codeColor = await code.evaluate((element) => getComputedStyle(element).color);
  await expect(code.locator(".hljs-keyword")).not.toHaveCSS("color", codeColor);

  await modes.getByRole("button", { name: "Vista previa", exact: true }).click();
  await expect(modes.getByRole("button", { name: "Vista previa", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(bodyInput(page)).toHaveCount(0);
  await expect(preview.getByRole("heading", { name: "Borrador sin guardar", exact: true })).toBeVisible();

  await modes.getByRole("button", { name: "Editar", exact: true }).click();
  await expect(bodyInput(page)).toHaveValue(draftBody);
  await expect(titleInput(page)).toHaveValue(draftTitle);
  await expect(page.getByText("Cambios pendientes", { exact: true })).toBeVisible();
  expect(await readDocumentState(app, saved.id)).toEqual(before);
});

test("T-14 guarda con Control+S, persiste tras recargar y conserva el borrador ante un rechazo", async ({ page, app }, testInfo) => {
  await openEditor(page, app);
  let saved = await createNote(page, "T-14 · Versión 1", "# Versión 1 guardada con botón");
  await titleInput(page).fill("T-14 · Versión 2");
  await bodyInput(page).fill("# Versión 2 guardada con Control+S");
  await expect(page.getByText("Cambios pendientes", { exact: true })).toBeVisible();
  saved = await saveFromEditor(page, saved.id, true);
  expect(await requestJson(app, documentRoute(saved.id))).toEqual(saved);

  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByRole("complementary", { name: "Biblioteca de notas" })
    .getByText("Cargando biblioteca…", { exact: true })).toHaveCount(0);
  await openNote(page, saved);
  const beforeFailure = await readDocumentState(app, saved.id);
  const draftTitle = "T-14 · Borrador sin guardar";
  const draftBody = "# Borrador sin guardar\n\nEste texto debe permanecer editable.";
  await titleInput(page).fill(draftTitle);
  await bodyInput(page).fill(draftBody);

  const rejectionMessage = "T-14 · rechazo controlado del guardado";
  let rejectedRequests = 0;
  const rejectSave = async (route) => {
    if (route.request().method() !== "PUT") return route.continue();
    rejectedRequests += 1;
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: rejectionMessage }),
    });
  };
  const saveUrl = `${app.url}${documentRoute(saved.id)}`;
  await page.route(saveUrl, rejectSave);
  try {
    const rejected = page.waitForResponse((response) => isDocumentResponse(response, saved.id, "PUT"));
    await bodyInput(page).press("Control+s");
    const rejectedResponse = await rejected;
    expect(rejectedResponse.status()).toBe(503);
    const afterRejection = await readDocumentState(app, saved.id);
    await testInfo.attach("T-14-rechazo-y-persistencia", {
      body: JSON.stringify({
        preparedStatus: 503,
        observedStatus: rejectedResponse.status(),
        before: beforeFailure,
        after: afterRejection,
      }, null, 2),
      contentType: "application/json",
    });
    const errorAlert = page.getByRole("alert").filter({
      has: page.getByRole("button", { name: "Cerrar mensaje", exact: true }),
    });
    await expect(errorAlert).toHaveCount(1);
    await expect(errorAlert).toBeVisible();
    await expect(errorAlert).toContainText(rejectionMessage);
    expect(afterRejection).toEqual(beforeFailure);
    await expect(bodyInput(page)).toBeEnabled();
    await expect(bodyInput(page)).toHaveValue(draftBody);
    await expect(titleInput(page)).toHaveValue(draftTitle);
    await expect(page.getByText("Cambios pendientes", { exact: true })).toBeVisible();
    await bodyInput(page).fill(`${draftBody}\n\nSigo editando después del rechazo.`);
    await expect(bodyInput(page)).toHaveValue(`${draftBody}\n\nSigo editando después del rechazo.`);
    expect(rejectedRequests).toBe(1);
    expect(await readDocumentState(app, saved.id)).toEqual(beforeFailure);
  } finally {
    await page.unroute(saveUrl, rejectSave);
  }
});

test("T-15 cancelar conserva B y confirmar elimina solo B", async ({ page, app }) => {
  await openEditor(page, app);
  const a = await createNote(page, "T-15 · Nota A", "# A · Versión 1 conservada");
  const b = await createNote(page, "T-15 · Nota B", "# B · Versión 1 para eliminar");
  const beforeA = await readDocumentState(app, a.id);
  const beforeB = await readDocumentState(app, b.id);
  const dialog = page.getByRole("alertdialog", { name: "Eliminar nota", exact: true });
  await page.getByRole("button", { name: "Eliminar nota", exact: true }).click();
  await expect(dialog.getByText(b.title, { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(dialog).toBeHidden();
  expect(await readDocumentState(app, b.id)).toEqual(beforeB);

  await page.getByRole("button", { name: "Eliminar nota", exact: true }).click();
  const removed = page.waitForResponse((response) => isDocumentResponse(response, b.id, "DELETE"));
  await dialog.getByRole("button", { name: "Eliminar", exact: true }).click();
  expect((await removed).status()).toBe(204);
  await expect(dialog).toBeHidden();
  await expect(page.getByText("Sin nota abierta", { exact: true })).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Biblioteca de notas" })
    .getByTitle(`Abrir o mover ${b.title}`, { exact: true })).toHaveCount(0);
  await requestJson(app, documentRoute(b.id), { status: 404 });
  expect(await readDocumentState(app, a.id)).toEqual(beforeA);

  await page.reload({ waitUntil: "domcontentloaded" });
  await openNote(page, a);
  await requestJson(app, documentRoute(b.id), { status: 404 });
});

test("T-17 la respuesta del primer borrador llega al final y se conserva el segundo", async ({ page, app }, testInfo) => {
  // Simula un transporte que completa las peticiones aunque se aborte su señal.
  // Las respuestas siguen procediendo del servidor real.
  await page.addInitScript(() => {
    const nativeFetch = window.fetch.bind(window);
    window.__activity02ParsedPreviews = [];
    window.fetch = async (input, init) => {
      const url = new URL(typeof input === "string" ? input : input.url, location.href);
      if (url.pathname !== "/api/preview") return nativeFetch(input, init);
      const { signal, ...withoutSignal } = init ?? {};
      const response = await nativeFetch(input, withoutSignal);
      const nativeJson = response.json.bind(response);
      response.json = async () => {
        const data = await nativeJson();
        window.__activity02ParsedPreviews.push(data.requestId);
        return data;
      };
      return response;
    };
  });
  await openEditor(page, app);
  const saved = await createNote(page, "T-17 · Nota guardada", "# Versión 1 guardada");
  const preview = page.getByRole("article", { name: "Markdown formateado", exact: true });
  await expect(preview.getByRole("heading", { name: "Versión 1 guardada", exact: true })).toBeVisible();
  const before = await readDocumentState(app, saved.id);
  const firstText = "# Primer borrador retrasado\n\nEste resultado debe descartarse.";
  const secondText = "# Segundo borrador vigente\n\nEste resultado debe permanecer.";
  const firstReady = Promise.withResolvers();
  const releaseFirst = Promise.withResolvers();
  const firstFinished = Promise.withResolvers();
  const secondFinished = Promise.withResolvers();
  const events = [];
  let routeError = null;

  await page.route("**/api/preview", async (route) => {
    const payload = route.request().postDataJSON();
    if (![firstText, secondText].includes(payload.markdown)) return route.continue();
    const isFirst = payload.markdown === firstText;
    try {
      const response = await route.fetch();
      const data = await response.json();
      events.push({ phase: "server-response", requestId: data.requestId, markdown: payload.markdown });
      if (isFirst) {
        firstReady.resolve(data);
        await releaseFirst.promise;
      }
      await route.fulfill({ response });
      events.push({ phase: "released-to-browser", requestId: data.requestId });
      if (isFirst) firstFinished.resolve(data);
      else secondFinished.resolve(data);
    } catch (error) {
      routeError = String(error);
      firstReady.resolve(null);
      firstFinished.resolve(null);
      secondFinished.resolve(null);
    }
  });

  try {
    await bodyInput(page).fill(firstText);
    const first = await firstReady.promise;
    expect(routeError).toBeNull();
    expect(first.documentId).toBe(saved.id);
    await bodyInput(page).fill(secondText);
    const second = await secondFinished.promise;
    expect(routeError).toBeNull();
    expect(second.requestId).toBeGreaterThan(first.requestId);
    await expect(preview.getByRole("heading", { name: "Segundo borrador vigente", exact: true })).toBeVisible();

    releaseFirst.resolve();
    await firstFinished.promise;
    expect(routeError).toBeNull();
    await expect.poll(() => page.evaluate(({ firstId, secondId }) =>
      window.__activity02ParsedPreviews.filter((id) => id === firstId || id === secondId),
    { firstId: first.requestId, secondId: second.requestId })).toEqual([second.requestId, first.requestId]);
    await expect(preview.getByRole("heading", { name: "Segundo borrador vigente", exact: true })).toBeVisible();
    await expect(preview.getByText("Este resultado debe permanecer.", { exact: true })).toBeVisible();
    await expect(preview.getByRole("heading", { name: "Primer borrador retrasado", exact: true })).toHaveCount(0);
    await expect(bodyInput(page)).toHaveValue(secondText);
    expect(await readDocumentState(app, saved.id)).toEqual(before);
  } finally {
    releaseFirst.resolve();
    await page.unrouteAll({ behavior: "wait" });
    await testInfo.attach("T-17-orden-de-respuestas", {
      body: JSON.stringify({ events, routeError }, null, 2),
      contentType: "application/json",
    });
  }
});
