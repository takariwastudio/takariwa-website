/**
 * Sanitizador HTML de lista blanca para el contenido enriquecido del Blog
 * (generado con Tiptap). Cero dependencias de DOM/jsdom para funcionar sin
 * fricción en Node y Edge serverless.
 */

const BLOCKED_CONTAINER_TAGS = [
  "script",
  "style",
  "svg",
  "math",
  "object",
  "embed",
  "applet",
  "form",
  "textarea",
  "title",
  "head",
  "noscript",
  "template",
];

const SELF_CLOSING_TAGS = new Set(["br", "hr", "img"]);

const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "hr",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "del",
  "h2",
  "h3",
  "h4",
  "ul",
  "ol",
  "li",
  "blockquote",
  "pre",
  "code",
  "div",
  "a",
  "img",
  "iframe",
]);

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function isSafeHref(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  if (value.startsWith("#")) return true;

  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:" ||
      parsed.protocol === "mailto:" ||
      parsed.protocol === "tel:"
    );
  } catch {
    return false;
  }
}

function isSafeImageSrc(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;

  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isSafeIframeSrc(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;

  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return (
      ((host === "www.youtube.com" ||
        host === "youtube.com" ||
        host === "www.youtube-nocookie.com" ||
        host === "youtube-nocookie.com") &&
        parsed.pathname.startsWith("/embed/")) ||
      (host === "player.vimeo.com" && parsed.pathname.startsWith("/video/"))
    );
  } catch {
    return false;
  }
}

function parseAttributes(rawAttrs: string): Map<string, string> {
  const attrs = new Map<string, string>();
  const attrRegex =
    /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(rawAttrs)) !== null) {
    const name = match[1].toLowerCase();
    const val = match[2] ?? match[3] ?? match[4] ?? "";
    if (!name.startsWith("on")) {
      attrs.set(name, val);
    }
  }
  return attrs;
}

export function sanitizeBlogHtml(html: string): string {
  if (!html) return "";

  let cleaned = html.replace(/<!--[\s\S]*?-->/g, "");

  for (const tag of BLOCKED_CONTAINER_TAGS) {
    const blockRegex = new RegExp(
      `<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}\\s*>`,
      "gi",
    );
    cleaned = cleaned.replace(blockRegex, "");
    const openOrSelfRegex = new RegExp(`<\\/?${tag}\\b[^>]*>`, "gi");
    cleaned = cleaned.replace(openOrSelfRegex, "");
  }

  cleaned = cleaned.replace(
    /<iframe\b([^>]*)>[\s\S]*?<\/iframe\s*>|<iframe\b([^>]*)\/?>/gi,
    (_full, attrsA?: string, attrsB?: string) => {
      const attrs = parseAttributes(attrsA ?? attrsB ?? "");
      const src = attrs.get("src") ?? "";
      if (!isSafeIframeSrc(src)) return "";
      const safeAttrs = [
        `src="${escapeAttr(src.trim())}"`,
        'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"',
        "allowfullscreen",
      ];
      const title = attrs.get("title");
      if (title) safeAttrs.push(`title="${escapeAttr(title)}"`);
      return `<iframe ${safeAttrs.join(" ")}></iframe>`;
    },
  );

  return cleaned.replace(
    /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*)>/g,
    (_full, slash: string, rawTag: string, rawAttrs: string) => {
      const tag = rawTag.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) {
        return "";
      }

      const isClosing = slash === "/";
      if (isClosing) {
        return SELF_CLOSING_TAGS.has(tag) ? "" : `</${tag}>`;
      }

      const attrs = parseAttributes(rawAttrs);

      if (tag === "a") {
        const href = attrs.get("href") ?? "";
        if (!isSafeHref(href)) {
          return "<a>";
        }
        const safeAttrs = [`href="${escapeAttr(href.trim())}"`];
        if (attrs.get("target") === "_blank" || /^https?:\/\//i.test(href.trim())) {
          safeAttrs.push('target="_blank"', 'rel="noopener noreferrer"');
        }
        return `<a ${safeAttrs.join(" ")}>`;
      }

      if (tag === "img") {
        const src = attrs.get("src") ?? "";
        if (!isSafeImageSrc(src)) return "";
        const safeAttrs = [`src="${escapeAttr(src.trim())}"`];
        const alt = attrs.get("alt");
        if (alt !== undefined) safeAttrs.push(`alt="${escapeAttr(alt)}"`);
        const title = attrs.get("title");
        if (title) safeAttrs.push(`title="${escapeAttr(title)}"`);
        return `<img ${safeAttrs.join(" ")}>`;
      }

      if (tag === "iframe") {
        const src = attrs.get("src") ?? "";
        if (!isSafeIframeSrc(src)) return "";
        const safeAttrs = [
          `src="${escapeAttr(src.trim())}"`,
          'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"',
          "allowfullscreen",
        ];
        const title = attrs.get("title");
        if (title) safeAttrs.push(`title="${escapeAttr(title)}"`);
        return `<iframe ${safeAttrs.join(" ")}>`;
      }

      if (tag === "div") {
        if (attrs.has("data-youtube-video")) {
          return "<div data-youtube-video>";
        }
        return "<div>";
      }

      return `<${tag}>`;
    },
  );
}
