"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import {
  CONTACT_STATUSES,
  CONTACT_STATUS_LABEL,
  type ContactStatus,
} from "@/lib/contact-status";
import { deleteContact, updateContactStatus } from "./actions";

export function ContactActions({
  id,
  initialStatus,
}: {
  id: string;
  initialStatus: string;
}) {
  const [isPending, startTransition] = useTransition();

  function handleStatusChange(next: ContactStatus) {
    startTransition(async () => {
      const res = await updateContactStatus(id, next);
      if (!res.ok) alert(res.error ?? "Error actualizando estado.");
    });
  }

  function handleDelete() {
    if (!confirm("¿Eliminar este mensaje de contacto permanentemente?")) return;
    startTransition(async () => {
      const res = await deleteContact(id);
      if (!res.ok) alert(res.error ?? "Error eliminando contacto.");
    });
  }

  return (
    <div className="flex items-center gap-2">
      <select
        value={initialStatus}
        disabled={isPending}
        onChange={(e) => handleStatusChange(e.target.value as ContactStatus)}
        aria-label="Cambiar estado de contacto"
        className="rounded-lg border border-border bg-background px-2.5 py-1.5 font-body text-xs text-foreground outline-none focus:border-primary disabled:opacity-50"
      >
        {CONTACT_STATUSES.map((st) => (
          <option key={st} value={st}>
            {CONTACT_STATUS_LABEL[st]}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={handleDelete}
        disabled={isPending}
        title="Eliminar contacto"
        aria-label="Eliminar contacto"
        className="flex size-7 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-destructive hover:text-destructive disabled:opacity-50"
      >
        <Trash2 className="size-3.5" />
      </button>
    </div>
  );
}
