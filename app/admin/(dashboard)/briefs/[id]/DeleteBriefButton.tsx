"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteBrief } from "../actions";

export function DeleteBriefButton({ id }: { id: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    if (
      !confirm(
        "¿Eliminar este brief y sus archivos adjuntos permanentemente? Esta acción no se puede deshacer.",
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res = await deleteBrief(id);
      if (res.ok) {
        router.push("/admin/briefs");
        router.refresh();
      } else {
        alert(res.error ?? "No se pudo eliminar el brief.");
      }
    });
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isPending}
      className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 font-body text-xs text-muted-foreground transition-colors hover:border-destructive hover:text-destructive disabled:opacity-50"
    >
      <Trash2 className="size-3.5" />
      {isPending ? "Eliminando…" : "Eliminar"}
    </button>
  );
}
