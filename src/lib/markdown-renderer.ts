import hljs from "highlight.js/lib/core";
import javascript from "highlight.js/lib/languages/javascript";
import MarkdownIt from "markdown-it";
import sanitizeHtml from "sanitize-html";

hljs.registerLanguage("javascript", javascript);

const supportedJavaScriptLanguages = new Set(["js", "javascript"]);
const supportedHighlightClasses = new Set([
  "function_",
  "title_",
  "params_",
  "language_",
  "built_in",
  "literal_",
]);

const markdown = new MarkdownIt({
  html: false,
  linkify: false,
  highlight(code, language) {
    const normalizedLanguage = language.trim().toLowerCase();
    if (!supportedJavaScriptLanguages.has(normalizedLanguage)) return "";

    try {
      return hljs.highlight(code, {
        language: "javascript",
        ignoreIllegals: true,
      }).value;
    } catch {
      return "";
    }
  },
});

function getAllowedHttpUrl(value: string | undefined): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);
    if (
      (url.protocol !== "http:" && url.protocol !== "https:") ||
      !url.hostname
    ) {
      return null;
    }
    return url.href;
  } catch {
    return null;
  }
}

function sanitizeRenderedHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "a",
      "blockquote",
      "br",
      "code",
      "del",
      "em",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "hr",
      "li",
      "ol",
      "p",
      "pre",
      "s",
      "span",
      "strong",
      "ul",
    ],
    allowedAttributes: {
      a: ["href", "rel", "target"],
      code: ["class"],
      ol: ["start"],
      span: ["class"],
    },
    allowedSchemes: ["http", "https"],
    allowProtocolRelative: false,
    nestingLimit: 30,
    transformTags: {
      a: (_tagName, attributes): sanitizeHtml.Tag => {
        const href = getAllowedHttpUrl(attributes.href);
        if (!href) return { tagName: "span", attribs: {} };

        return {
          tagName: "a",
          attribs: {
            href,
            rel: "noopener noreferrer",
            target: "_blank",
          },
        };
      },
      code: (_tagName, attributes): sanitizeHtml.Tag => {
        const languageClass = attributes.class
          ?.split(/\s+/)
          .find((className) => className.startsWith("language-"));
        const language = languageClass?.slice("language-".length).toLowerCase();

        if (!language || !supportedJavaScriptLanguages.has(language)) {
          return { tagName: "code", attribs: {} };
        }

        return {
          tagName: "code",
          attribs: { class: `language-${language} hljs` },
        };
      },
      span: (_tagName, attributes): sanitizeHtml.Tag => {
        const classNames = (attributes.class ?? "")
          .split(/\s+/)
          .filter(
            (className) =>
              className.startsWith("hljs-") ||
              supportedHighlightClasses.has(className),
          );

        return {
          tagName: "span",
          attribs: classNames.length > 0 ? { class: classNames.join(" ") } : {},
        };
      },
    },
  });
}

export function renderMarkdown(markdownSource: string): string {
  return sanitizeRenderedHtml(markdown.render(markdownSource));
}
