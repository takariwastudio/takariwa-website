import type { BadgeVariant } from "@/lib/brief-status";

export const CONTACT_STATUSES = ["nuevo", "contactado", "archivado"] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export const CONTACT_STATUS_LABEL: Record<ContactStatus, string> = {
  nuevo: "Nuevo",
  contactado: "Contactado",
  archivado: "Archivado",
};

export const CONTACT_STATUS_VARIANT: Record<ContactStatus, BadgeVariant> = {
  nuevo: "accent",
  contactado: "default",
  archivado: "outline",
};

export function contactStatusLabel(status: string): string {
  return CONTACT_STATUS_LABEL[status as ContactStatus] ?? status;
}

export function contactStatusVariant(status: string): BadgeVariant {
  return CONTACT_STATUS_VARIANT[status as ContactStatus] ?? "outline";
}
