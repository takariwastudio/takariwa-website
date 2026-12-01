import { afterEach, describe, expect, it, vi } from "vitest";
import { escapeHtml } from "./email";
import { postToDiscord } from "./discord";

describe("escapeHtml", () => {
  it("escapa caracteres especiales HTML para prevenir inyección en correos", () => {
    expect(escapeHtml('<img src=x onerror="alert(1)"> & \'test\'')).toBe(
      "&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; &#39;test&#39;",
    );
  });
});

describe("postToDiscord", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("retorna sent: true cuando Discord responde 204 OK", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(null, { status: 204 }),
    );

    const res = await postToDiscord("https://discord.com/api/webhooks/test", {
      title: "Prueba",
      description: "Desc",
      color: 0xf8c93d,
      fields: [{ name: "Campo", value: "Valor", inline: true }],
      url: "https://takariwa.studio/admin",
    });

    expect(res).toEqual({ sent: true });
  });

  it("retorna sent: false cuando Discord rechaza con HTTP 400 o 429", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("Bad Request", { status: 400 }),
    );

    const res = await postToDiscord("https://discord.com/api/webhooks/test", {
      title: "Prueba",
      description: "Desc",
      color: 0xf8c93d,
      fields: [{ name: "Campo", value: "", inline: true }],
      url: "https://takariwa.studio/admin",
    });

    expect(res).toEqual({ sent: false });
  });
});
