const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const downloadsDirectory = path.resolve(
  process.cwd(),
  "artifacts",
  "playwright",
  "downloads",
);

function safeFilenamePart(value) {
  return String(value || "download")
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100) || "download";
}

async function saveDownload(download, label = "download") {
  await fs.mkdir(downloadsDirectory, { recursive: true });
  const filename = [
    safeFilenamePart(label),
    randomUUID().slice(0, 8),
    safeFilenamePart(path.basename(download.suggestedFilename())),
  ].join("-");
  const destination = path.join(downloadsDirectory, filename);
  await download.saveAs(destination);
  return destination;
}

module.exports = { downloadsDirectory, saveDownload };
