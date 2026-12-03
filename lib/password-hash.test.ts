import { describe, expect, it } from "vitest";
import { hashPassword, verifyPasswordHash } from "./password-hash";

describe("password-hash (scrypt)", () => {
  it("genera un hash scrypt con sal aleatoria y verifica la clave correcta", async () => {
    const h1 = await hashPassword("MiClaveSegura#2026");
    const h2 = await hashPassword("MiClaveSegura#2026");
    expect(h1).not.toBe(h2);
    expect(h1.startsWith("scrypt:")).toBe(true);
    expect(await verifyPasswordHash("MiClaveSegura#2026", h1)).toBe(true);
  });

  it("rechaza contraseñas incorrectas o hashes malformados", async () => {
    const hash = await hashPassword("Correcta123!");
    expect(await verifyPasswordHash("Incorrecta123!", hash)).toBe(false);
    expect(await verifyPasswordHash("Correcta123!", "invalido")).toBe(false);
    expect(await verifyPasswordHash("Correcta123!", "scrypt:abc:zz")).toBe(
      false,
    );
  });
});
