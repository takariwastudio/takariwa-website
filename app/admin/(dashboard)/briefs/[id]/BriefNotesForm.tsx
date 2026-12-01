"use client";

import { useState, useTransition } from "react";
import { updateBriefNotes } from "../actions";

export function BriefNotesForm({
  id,
  initialNotes,
}: {
  id: string;
  initialNotes: string;
}) {
  const [notes, setNotes] = useState(initialNotes);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    setError(null);
    startTransition(async () => {
      const res = await updateBriefNotes(id, notes);
      if (res.ok) {
        setSaved(true);
      } else {
        setError(res.error ?? "No se pudieron guardar las notas.");
      }
    });
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-2.5">
      <textarea
        value={notes}
        onChange={(e) => {
          setNotes(e.target.value);
          setSaved(false);
        }}
        rows={3}
        placeholder="Notas internas del equipo (presupuesto estimado, responsable, próximos pasos)..."
        className="w-full rounded-lg border border-border bg-background px-3 py-2 font-body text-sm text-foreground outline-none focus:border-primary"
      />
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-full bg-primary px-4 py-1.5 font-body text-xs font-semibold text-primary-foreground disabled:opacity-50"
        >
          {isPending ? "Guardando…" : "Guardar notas"}
        </button>
        {saved && (
          <span className="font-body text-xs text-accent">
            Notas guardadas ✓
          </span>
        )}
        {error && (
          <span className="font-body text-xs text-destructive">{error}</span>
        )}
      </div>
    </form>
  );
}
