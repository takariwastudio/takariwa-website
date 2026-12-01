"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { POST_CATEGORIES } from "@/lib/posts";
import { TiptapEditor } from "./TipTapEditor";
import { createPost } from "./actions";

type Status = "idle" | "submitting" | "error";

export function CreatePostForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [content, setContent] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("submitting");
    setErrorMessage("");

    const formData = new FormData(event.currentTarget);
    formData.set("content", content);

    const result = await createPost(formData);

    if (result.ok) {
      setStatus("idle");
      setContent("");
      formRef.current?.reset();
    } else {
      setStatus("error");
      setErrorMessage(result.error ?? "Algo salió mal.");
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="title"
            className="mb-1 block font-body text-xs font-medium text-muted-foreground"
          >
            Título
          </label>
          <input
            id="title"
            name="title"
            type="text"
            required
            disabled={status === "submitting"}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 font-body text-sm text-foreground outline-none focus:border-primary"
          />
        </div>

        <div>
          <label
            htmlFor="category"
            className="mb-1 block font-body text-xs font-medium text-muted-foreground"
          >
            Categoría
          </label>
          <select
            id="category"
            name="category"
            required
            disabled={status === "submitting"}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 font-body text-sm text-foreground outline-none focus:border-primary"
          >
            <option value="">Selecciona…</option>
            {POST_CATEGORIES.map((cat) => (
              <option key={cat.key} value={cat.key}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="author"
            className="mb-1 block font-body text-xs font-medium text-muted-foreground"
          >
            Autor
          </label>
          <input
            id="author"
            name="author"
            type="text"
            placeholder="Takariwa Studio"
            disabled={status === "submitting"}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 font-body text-sm text-foreground outline-none focus:border-primary"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="excerpt"
            className="mb-1 block font-body text-xs font-medium text-muted-foreground"
          >
            Extracto{" "}
            <span className="text-muted-foreground/70">
              (resumen corto — aparece en la tarjeta del listado y en Google)
            </span>
          </label>
          <textarea
            id="excerpt"
            name="excerpt"
            rows={2}
            disabled={status === "submitting"}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 font-body text-sm text-foreground outline-none focus:border-primary"
          />
        </div>

        <div>
          <label
            htmlFor="cover"
            className="mb-1 block font-body text-xs font-medium text-muted-foreground"
          >
            Imagen de portada{" "}
            <span className="text-muted-foreground/70">
              (recomendado: 1200×630px, WebP)
            </span>
          </label>
          <input
            id="cover"
            name="cover"
            type="file"
            accept="image/webp,image/png,image/jpeg"
            disabled={status === "submitting"}
            className="w-full font-body text-sm text-foreground/70 file:mr-3 file:rounded-lg file:border-0 file:bg-muted file:px-3 file:py-1.5 file:font-body file:text-sm file:font-medium file:text-foreground"
          />
        </div>

        <div>
          <label
            htmlFor="status"
            className="mb-1 block font-body text-xs font-medium text-muted-foreground"
          >
            Estado
          </label>
          <select
            id="status"
            name="status"
            disabled={status === "submitting"}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 font-body text-sm text-foreground outline-none focus:border-primary"
          >
            <option value="draft">Borrador</option>
            <option value="published">Publicado</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block font-body text-xs font-medium text-muted-foreground">
            Contenido
          </label>
          <TiptapEditor content={content} onChange={setContent} />
        </div>
      </div>

      <div>
        <Button type="submit" disabled={status === "submitting"}>
          {status === "submitting" ? "Guardando…" : "Crear artículo"}
        </Button>
      </div>

      {status === "error" && (
        <p className="font-body text-sm text-destructive">{errorMessage}</p>
      )}
    </form>
  );
}
