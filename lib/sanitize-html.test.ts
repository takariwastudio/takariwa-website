import { describe, expect, it } from "vitest";
import { sanitizeBlogHtml } from "./sanitize-html";

describe("sanitizeBlogHtml", () => {
  it("preserva etiquetas editoriales seguras de Tiptap", () => {
    const input =
      "<h2>Título</h2><p>Texto con <strong>negrita</strong> y <em>cursiva</em>.</p><ul><li>Uno</li></ul>";
    expect(sanitizeBlogHtml(input)).toBe(input);
  });

  it("elimina bloques <script>, <style>, <svg> y manejadores on*", () => {
    const input =
      '<p onclick="alert(1)">Hola</p><script>fetch("https://evil.test")</script><svg onload="alert(2)"><circle /></svg>';
    const output = sanitizeBlogHtml(input);
    expect(output).toBe("<p>Hola</p>");
    expect(output).not.toContain("script");
    expect(output).not.toContain("onclick");
    expect(output).not.toContain("svg");
  });

  it("bloquea esquemas peligrosos javascript: y data: en enlaces e imágenes", () => {
    const input =
      '<a href="javascript:alert(1)">Click</a><img src="data:text/html,<script>alert(1)</script>" onerror="alert(2)">';
    const output = sanitizeBlogHtml(input);
    expect(output).toBe("<a>Click</a>");
  });

  it("fuerza target=_blank y rel=noopener noreferrer en links externos", () => {
    const output = sanitizeBlogHtml(
      '<a href="https://takariwa.studio/trabajos">Portafolio</a>',
    );
    expect(output).toBe(
      '<a href="https://takariwa.studio/trabajos" target="_blank" rel="noopener noreferrer">Portafolio</a>',
    );
  });

  it("permite iframes de YouTube/Vimeo y descarta dominios arbitrarios", () => {
    const good = sanitizeBlogHtml(
      '<div data-youtube-video><iframe src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"></iframe></div>',
    );
    expect(good).toContain("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");

    const bad = sanitizeBlogHtml(
      '<iframe src="https://evil.example.com/phishing"></iframe>',
    );
    expect(bad).toBe("");
  });
});
