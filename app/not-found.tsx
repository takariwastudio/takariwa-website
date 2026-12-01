import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-ink px-6 text-center text-paper">
      <p className="font-body text-xs tracking-[0.24em] text-yellow uppercase">
        Error 404
      </p>
      <h1 className="font-display mt-3 text-5xl leading-none sm:text-6xl">
        Página no encontrada
      </h1>
      <p className="mt-4 max-w-md font-body text-sm leading-relaxed text-paper/70">
        La ruta que buscas no existe o cambió de ubicación.
      </p>
      <Link
        href="/"
        className="mt-8 rounded-full bg-yellow px-5 py-2.5 font-body text-sm font-semibold text-ink"
      >
        Volver al inicio
      </Link>
    </main>
  );
}
