"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Youtube from "@tiptap/extension-youtube";
import Placeholder from "@tiptap/extension-placeholder";
import { useRef } from "react";
import { uploadBlogImage } from "./actions";

export function TiptapEditor({
  content,
  onChange,
}: {
  content: string;
  onChange: (html: string) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Image.configure({ inline: false, allowBase64: false }),
      Link.configure({ openOnClick: false, autolink: true }),
      Youtube.configure({ controls: true, nocookie: true }),
      Placeholder.configure({
        placeholder: "Escribe el contenido del artículo aquí...",
      }),
    ],
    content,
    editorProps: {
      attributes: {
        class:
          "min-h-[400px] w-full rounded-b-lg border-x border-b border-border bg-background px-4 py-3 font-body text-sm text-foreground outline-none prose prose-invert max-w-none",
      },
    },
    onUpdate({ editor }) {
      onChange(editor.getHTML());
    },
  });

  async function handleImageUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !editor) return;

    const formData = new FormData();
    formData.append("image", file);

    const result = await uploadBlogImage(formData);

    if (result.ok && result.url) {
      editor.chain().focus().setImage({ src: result.url }).run();
    } else {
      alert(result.error ?? "No se pudo subir la imagen.");
    }

    event.target.value = "";
  }

  function handleYoutube() {
    const url = prompt("Pega la URL del video de YouTube:");
    if (!url || !editor) return;
    const ok = editor.commands.setYoutubeVideo({ src: url.trim() });
    if (!ok) {
      alert("Ingresa una URL válida de YouTube (watch, youtu.be o shorts).");
    }
  }

  function handleLink() {
    const url = prompt("URL del enlace:");
    if (!url || !editor) return;
    editor.chain().focus().setLink({ href: url }).run();
  }

  if (!editor) return null;

  const btnBase =
    "px-2 py-1 font-body text-xs rounded transition-colors hover:bg-muted";
  const btnActive = "bg-muted text-foreground font-bold";
  const btnInactive = "text-muted-foreground";

  return (
    <div className="w-full">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 rounded-t-lg border border-border bg-card px-2 py-1.5">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`${btnBase} ${editor.isActive("bold") ? btnActive : btnInactive}`}
        >
          <strong>B</strong>
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`${btnBase} ${editor.isActive("italic") ? btnActive : btnInactive}`}
        >
          <em>I</em>
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={`${btnBase} ${editor.isActive("strike") ? btnActive : btnInactive}`}
        >
          <s>S</s>
        </button>

        <div className="mx-1 h-4 w-px bg-border" />

        <button
          type="button"
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
          className={`${btnBase} ${editor.isActive("heading", { level: 2 }) ? btnActive : btnInactive}`}
        >
          H2
        </button>

        <button
          type="button"
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 3 }).run()
          }
          className={`${btnBase} ${editor.isActive("heading", { level: 3 }) ? btnActive : btnInactive}`}
        >
          H3
        </button>

        <div className="mx-1 h-4 w-px bg-border" />

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`${btnBase} ${editor.isActive("bulletList") ? btnActive : btnInactive}`}
        >
          • Lista
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`${btnBase} ${editor.isActive("orderedList") ? btnActive : btnInactive}`}
        >
          1. Lista
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`${btnBase} ${editor.isActive("blockquote") ? btnActive : btnInactive}`}
        >
          ❝
        </button>

        <div className="mx-1 h-4 w-px bg-border" />

        <button
          type="button"
          onClick={handleLink}
          className={`${btnBase} ${editor.isActive("link") ? btnActive : btnInactive}`}
        >
          🔗 Link
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className={`${btnBase} ${btnInactive}`}
        >
          🖼 Imagen
        </button>

        <button
          type="button"
          onClick={handleYoutube}
          className={`${btnBase} ${btnInactive}`}
        >
          ▶ Video
        </button>

        <div className="mx-1 h-4 w-px bg-border" />

        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          className={`${btnBase} ${btnInactive} disabled:opacity-30`}
        >
          ↩
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          className={`${btnBase} ${btnInactive} disabled:opacity-30`}
        >
          ↪
        </button>
      </div>

      <EditorContent editor={editor} />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/webp,image/png,image/jpeg"
        className="hidden"
        onChange={handleImageUpload}
      />
    </div>
  );
}
