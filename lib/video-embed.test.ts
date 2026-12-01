import { describe, expect, it } from "vitest";
import { toVideoEmbed } from "./video-embed";

describe("toVideoEmbed", () => {
  it("convierte enlaces estándar, cortos y shorts de YouTube", () => {
    expect(toVideoEmbed("https://www.youtube.com/watch?v=abc123XYZ")).toEqual({
      type: "iframe",
      src: "https://www.youtube.com/embed/abc123XYZ",
    });
    expect(toVideoEmbed("https://youtu.be/abc123XYZ")).toEqual({
      type: "iframe",
      src: "https://www.youtube.com/embed/abc123XYZ",
    });
    expect(toVideoEmbed("https://youtube.com/shorts/short99")).toEqual({
      type: "iframe",
      src: "https://www.youtube.com/embed/short99",
    });
  });

  it("convierte enlaces de Vimeo", () => {
    expect(toVideoEmbed("https://vimeo.com/987654321")).toEqual({
      type: "iframe",
      src: "https://player.vimeo.com/video/987654321",
    });
  });

  it("detecta archivos directos .mp4 y .webm", () => {
    expect(toVideoEmbed("https://cdn.example.com/reel.webm")).toEqual({
      type: "file",
      src: "https://cdn.example.com/reel.webm",
    });
  });

  it("retorna null ante URLs vacías o no soportadas", () => {
    expect(toVideoEmbed("")).toBeNull();
    expect(toVideoEmbed("not-a-url")).toBeNull();
    expect(toVideoEmbed("https://example.com/pagina")).toBeNull();
  });
});
