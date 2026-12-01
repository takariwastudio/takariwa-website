"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  POST_CATEGORIES,
  type PostCategory,
  type PostStatus,
} from "@/lib/posts";
import { TiptapEditor } from "../TipTapEditor";
import { updatePost } from "../actions";

type Status = "idle" | "submitting" | "saved" | "error";

export function EditPostForm({
  id,
  title,
  excerpt,
  category,
  author,
  content,
  status: initialStatus,
}: {
  id: string;
  title: string;
  excerpt: string;
  category: PostCategory;
  author: string;
  content: string;
  status: PostStatus;
}) {
  const [formStatus, setFormStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [editorContent, setEditorContent] = useState(content);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormStatus("submitting");
    setErrorMessage("");

    const formData = new FormData(event.currentTarget);
    formData.set("content", editorContent);

    const result = await updatePost(id, formData);

    if (result.ok) {
      setFormStatus("saved");
    } else {
      setFormStatus("error");
      setErrorMessage(result.error ?? "Algo salió mal.");
    }
  }

  return (
    <form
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
            defaultValue={title}
            disabled={formStatus === "submitting"}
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
            defaultValue={category}
            disabled={formStatus === "submitting"}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 font-body text-sm text-foreground outline-none focus:border-primary"
          >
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
            defaultValue={author}
            disabled={formStatus === "submitting"}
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
            defaultValue={excerpt}
            disabled={formStatus === "submitting"}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 font-body text-sm text-foreground outline-none focus:border-primary"
          />
        </div>

        <div>
          <label
            htmlFor="cover"
            className="mb-1 block font-body text-xs font-medium text-muted-foreground"
          >
            Reemplazar portada (opcional){" "}
            <span className="text-muted-foreground/70">
              (recomendado: 1200×630px, WebP)
            </span>
          </label>
          <input
            id="cover"
            name="cover"
            type="file"
            accept="image/webp,image/png,image/jpeg"
            disabled={formStatus === "submitting"}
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
            defaultValue={initialStatus}
            disabled={formStatus === "submitting"}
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
          <TiptapEditor content={editorContent} onChange={setEditorContent} />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={formStatus === "submitting"}>
          {formStatus === "submitting" ? "Guardando…" : "Guardar cambios"}
        </Button>
        {formStatus === "saved" && (
          <p className="font-body text-sm text-muted-foreground">Guardado.</p>
        )}
        {formStatus === "error" && (
          <p className="font-body text-sm text-destructive">{errorMessage}</p>
        )}
      </div>
    </form>
  );
}
