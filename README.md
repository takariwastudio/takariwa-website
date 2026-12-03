# Takariwa Studio — Sitio Web & Panel Operativo

Plataforma web oficial, captación de briefs comerciales, portafolio dinámico, blog editorial y panel administrativo de **Takariwa Studio** (`https://takariwa.studio`).

## Stack Técnico

- **Framework:** Next.js 16.2 (App Router, `proxy.ts`, Server Actions, ISR) + React 19 + TypeScript 5
- **Estilos:** Tailwind CSS v4 + `@tailwindcss/typography`
- **Base de datos y Storage:** Supabase (PostgreSQL 17, RLS activo, Signed Upload URLs)
- **Notificaciones:** Resend (email transaccional) + Discord Incoming Webhooks
- **Testing:** Vitest

## Variables de Entorno

Copia `.env.example` a `.env.local` y configura:

| Variable | Uso |
| :--- | :--- |
| `NEXT_PUBLIC_SITE_URL` | URL canónica del sitio (`https://takariwa.studio`) |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | ID de medición de Google Analytics 4 (solo activo en producción fuera de `/admin`) |
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable / anon key (solo lectura pública sobre tablas autorizadas) |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (exclusiva de servidor) |
| `ADMIN_USER` | Usuario del panel `/admin` |
| `ADMIN_PASSWORD_HASH` | Hash `scrypt` de la clave del panel (`npm run hash-password -- "clave"`). Mantiene soporte legacy a `ADMIN_PASSWORD` si aún no se define |
| `ADMIN_SESSION_SECRET` | Secreto HMAC de al menos 32 caracteres (`openssl rand -hex 32`) |
| `RESEND_API_KEY` / `NOTIFY_EMAIL` / `NOTIFY_FROM` | Envío de notificaciones por correo |
| `DISCORD_WEBHOOK_URL` / `DISCORD_STATUS_WEBHOOK_URL` | Alertas operativas en Discord |

## Base de Datos y Migraciones

- El esquema completo de referencia vive en `supabase/schema.sql`.
- Las migraciones incrementales aplicadas en producción están versionadas en `supabase/migrations/`.
- Los tipos generados de base de datos viven en `lib/supabase/database.types.ts`.

## Comandos Principales

```bash
npm run dev       # Servidor de desarrollo
npm run lint      # Verificación ESLint
npx tsc --noEmit  # Chequeo estricto de tipos TypeScript
npm test          # Suite de tests unitarios (Vitest)
npm run build     # Build de producción
```

## Monitoreo Operativo

- **Healthcheck:** `GET /api/health` valida conectividad con Supabase y variables críticas de servidor (responde `200` o `503`), listo para conectar a UptimeRobot o BetterStack.
- **Exportación de Briefs:** `GET /api/admin/briefs/export` descarga el histórico en CSV UTF-8 (requiere sesión admin).
