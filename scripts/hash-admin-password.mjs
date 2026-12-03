import { randomBytes, scryptSync } from "node:crypto";

const password = process.argv[2];
if (!password) {
  console.error("Uso: npm run hash-password -- \"tu-contraseña-segura\"");
  process.exit(1);
}

const salt = randomBytes(16).toString("hex");
const derived = scryptSync(password, salt, 64).toString("hex");
console.log(`\nAgrega esto en tu .env.local y en Vercel (y luego puedes borrar ADMIN_PASSWORD):\n`);
console.log(`ADMIN_PASSWORD_HASH=scrypt:${salt}:${derived}\n`);
