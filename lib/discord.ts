import "server-only";
import {
  BRIEF_TYPE_LABEL,
  BRIEF_TYPE_COLOR_HEX,
  type BriefFormData,
  type BriefType,
} from "@/app/briefs/_shared/types";
import { statusLabel } from "@/lib/brief-status";
import { SITE_URL } from "@/lib/site";

function hexToDecimal(hex: string): number {
  return parseInt(hex, 16);
}

interface DiscordEmbed {
  title: string;
  description: string;
  color: number;
  fields: { name: string; value: string; inline: boolean }[];
  url: string;
}

function safeFieldValue(val: string, max = 1024): string {
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, max) : "—";
}

export async function postToDiscord(
  webhookUrl: string,
  embed: DiscordEmbed,
): Promise<{ sent: boolean }> {
  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        embeds: [
          {
            ...embed,
            fields: embed.fields.map((f) => ({
              ...f,
              value: safeFieldValue(f.value),
            })),
            footer: { text: "Takariwa Studio, disturbio creativo" },
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error(
        `Discord webhook respondió HTTP ${res.status}:`,
        body.slice(0, 300),
      );
      return { sent: false };
    }

    return { sent: true };
  } catch (err) {
    console.error("Error enviando notificación a Discord:", err);
    return { sent: false };
  }
}

export async function notifyDiscordBrief(
  type: BriefType,
  id: string,
  empresa: string,
  contacto: string,
  email: string,
  data: BriefFormData,
) {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    console.warn(
      "DISCORD_WEBHOOK_URL no configurado, se omite la notificación de Discord.",
    );
    return { sent: false };
  }

  const label = BRIEF_TYPE_LABEL[type];
  const adminUrl = `${SITE_URL}/admin/briefs/${id}`;

  const preview =
    type === "web"
      ? String(data.objetivo_principal ?? "")
      : type === "diseno"
        ? String(data.origen_marca ?? data.alma_marca ?? "")
        : type === "social"
          ? String(data.a_que_se_dedican ?? "")
          : String(data.mensaje_clave ?? data.objetivo_principal ?? "");

  const fields = [
    { name: "Empresa / marca", value: empresa || "—", inline: true },
    { name: "Contacto", value: contacto || "—", inline: true },
  ];
  if (email) fields.push({ name: "Correo", value: email, inline: true });
  if (preview) {
    fields.push({
      name: "Vistazo",
      value: preview.slice(0, 200),
      inline: false,
    });
  }

  return postToDiscord(webhookUrl, {
    title: `Nuevo brief de ${label}`,
    description: `**${contacto || "Alguien"}**, de **${empresa}**, llenó el brief de ${label.toLowerCase()}.`,
    color: hexToDecimal(BRIEF_TYPE_COLOR_HEX[type]),
    fields,
    url: adminUrl,
  });
}

export async function notifyDiscordContact(
  nombre: string,
  telefono: string,
  email: string,
  mensaje: string,
) {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    return { sent: false };
  }

  return postToDiscord(webhookUrl, {
    title: "Nuevo contacto desde la web",
    description: `**${nombre}** dejó un mensaje en el formulario principal.`,
    color: hexToDecimal("f8c93d"),
    fields: [
      { name: "Teléfono", value: telefono || "—", inline: true },
      { name: "Email", value: email || "—", inline: true },
      { name: "Mensaje", value: mensaje.slice(0, 400), inline: false },
    ],
    url: `${SITE_URL}/admin/contactos`,
  });
}

export async function notifyDiscordStatusChange(
  type: BriefType,
  id: string,
  empresa: string,
  contacto: string,
  fromStatus: string,
  toStatus: string,
) {
  const webhookUrl =
    process.env.DISCORD_STATUS_WEBHOOK_URL || process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    console.warn(
      "DISCORD_WEBHOOK_URL no configurado, se omite la notificación de cambio de estado.",
    );
    return { sent: false };
  }

  const adminUrl = `${SITE_URL}/admin/briefs/${id}`;

  return postToDiscord(webhookUrl, {
    title: "Cambio de estado",
    description: `**${empresa}**${contacto ? ` (${contacto})` : ""} pasó de estado.`,
    color: hexToDecimal(BRIEF_TYPE_COLOR_HEX[type]),
    fields: [
      {
        name: "Estado",
        value: `${statusLabel(fromStatus)} → **${statusLabel(toStatus)}**`,
        inline: false,
      },
    ],
    url: adminUrl,
  });
}
