"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Error no controlado en ruta:", error);
  }, [error]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-ink px-6 text-center text-paper">
      <p className="font-body text-xs tracking-[0.24em] text-orange uppercase">
        Error inesperado
      </p>
      <h1 className="font-display mt-3 text-5xl leading-none sm:text-6xl">
        Algo falló de nuestro lado
      </h1>
      <p className="mt-4 max-w-md font-body text-sm leading-relaxed text-paper/70">
        Ocurrió un problema procesando esta solicitud. Puedes reintentar o
        volver al inicio.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-full bg-yellow px-5 py-2.5 font-body text-sm font-semibold text-ink"
        >
          Reintentar
        </button>
        <Link
          href="/"
          className="rounded-full border border-paper/20 px-5 py-2.5 font-body text-sm font-semibold text-paper"
        >
          Ir al inicio
        </Link>
      </div>
    </main>
  );
}
