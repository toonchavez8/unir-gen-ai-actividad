const fs = require("node:fs");
const path = require("node:path");
const { parseDocument } = require("htmlparser2");
const { getElementsByTagName, textContent } = require("domutils");

function captureOutput(caseId, markdown, html) {
  const directory = path.resolve(__dirname, "../../artifacts/jest", caseId);
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, "input.md"), markdown, "utf8");
  fs.writeFileSync(path.join(directory, "output.html"), html, "utf8");
  return parseDocument(html);
}

function elements(parent, tagName) {
  return getElementsByTagName(tagName, parent.children ?? [], true);
}

function content(node) {
  return textContent(node);
}

module.exports = { captureOutput, elements, content };
