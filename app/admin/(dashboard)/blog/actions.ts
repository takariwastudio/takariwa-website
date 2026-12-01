"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import type { PostCategory, PostStatus } from "@/lib/posts";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

const VALID_CATEGORIES: PostCategory[] = [
  "diseño",
  "desarrollo",
  "audiovisual",
  "opinión",
  "casos de estudio",
];

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function slugifyFileName(name: string) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function parseCategory(value: unknown): PostCategory | null {
  return VALID_CATEGORIES.includes(value as PostCategory)
    ? (value as PostCategory)
    : null;
}

async function uniqueSlug(
  supabase: ReturnType<typeof createServerSupabase>,
  base: string,
) {
  const root = base || "articulo";
  let candidate = root;

  for (let attempt = 2; attempt <= 20; attempt++) {
    const { data } = await supabase
      .from("posts")
      .select("id")
      .eq("slug", candidate)
      .maybeSingle();

    if (!data) return candidate;
    candidate = `${root}-${attempt}`;
  }

  return `${root}-${crypto.randomUUID().slice(0, 6)}`;
}

export async function createPost(formData: FormData): Promise<ActionResult> {
  const title = formData.get("title")?.toString().trim() ?? "";
  const excerpt = formData.get("excerpt")?.toString().trim() ?? "";
  const category = parseCategory(formData.get("category")?.toString());
  const author = formData.get("author")?.toString().trim() || "Takariwa Studio";
  const content = formData.get("content")?.toString() ?? "";
  const status = (formData.get("status")?.toString() ?? "draft") as PostStatus;
  const cover = formData.get("cover");

  if (!title || !category) {
    return { ok: false, error: "Completa el título y la categoría." };
  }

  const supabase = createServerSupabase();
  const slug = await uniqueSlug(supabase, slugify(title));

  let coverUrl: string | null = null;

  if (cover instanceof File && cover.size > 0) {
    const fileName = `${slug}-cover-${crypto.randomUUID()}-${slugifyFileName(cover.name)}`;

    const { error: uploadError } = await supabase.storage
      .from("blog-images")
      .upload(fileName, cover, {
        contentType: cover.type || "image/webp",
        upsert: false,
      });

    if (uploadError) {
      console.error("Error subiendo portada:", uploadError);
      return { ok: false, error: "No se pudo subir la imagen de portada." };
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("blog-images").getPublicUrl(fileName);

    coverUrl = publicUrl;
  }

  const { error: insertError } = await supabase.from("posts").insert({
    slug,
    title,
    excerpt,
    category,
    author,
    content,
    status,
    cover_image_url: coverUrl,
    published_at: status === "published" ? new Date().toISOString() : null,
  });

  if (insertError) {
    console.error("Error guardando post:", insertError);
    if (coverUrl) {
      const path = coverUrl.split("/blog-images/")[1];
      if (path) await supabase.storage.from("blog-images").remove([path]);
    }
    return { ok: false, error: "No se pudo guardar el artículo." };
  }

  revalidatePath("/admin/blog");
  revalidatePath("/blog");

  return { ok: true };
}

export async function updatePost(
  id: string,
  formData: FormData,
): Promise<ActionResult> {
  const title = formData.get("title")?.toString().trim() ?? "";
  const excerpt = formData.get("excerpt")?.toString().trim() ?? "";
  const category = parseCategory(formData.get("category")?.toString());
  const author = formData.get("author")?.toString().trim() || "Takariwa Studio";
  const content = formData.get("content")?.toString() ?? "";
  const status = (formData.get("status")?.toString() ?? "draft") as PostStatus;
  const cover = formData.get("cover");

  if (!title || !category) {
    return { ok: false, error: "Completa el título y la categoría." };
  }

  const supabase = createServerSupabase();

  const updates: Record<string, unknown> = {
    title,
    excerpt,
    category,
    author,
    content,
    status,
    published_at: status === "published" ? new Date().toISOString() : null,
  };

  if (cover instanceof File && cover.size > 0) {
    const { data: existing } = await supabase
      .from("posts")
      .select("slug")
      .eq("id", id)
      .single();

    const slug = existing?.slug ?? id;
    const fileName = `${slug}-cover-${crypto.randomUUID()}-${slugifyFileName(cover.name)}`;

    const { error: uploadError } = await supabase.storage
      .from("blog-images")
      .upload(fileName, cover, {
        contentType: cover.type || "image/webp",
        upsert: false,
      });

    if (uploadError) {
      console.error("Error subiendo portada:", uploadError);
      return { ok: false, error: "No se pudo subir la nueva portada." };
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("blog-images").getPublicUrl(fileName);

    updates.cover_image_url = publicUrl;
  }

  const { error } = await supabase.from("posts").update(updates).eq("id", id);

  if (error) {
    console.error("Error actualizando post:", error);
    return { ok: false, error: "No se pudo actualizar el artículo." };
  }

  revalidatePath("/admin/blog");
  revalidatePath(`/admin/blog/${id}`);
  revalidatePath("/blog");

  return { ok: true };
}

export async function deletePost(id: string): Promise<ActionResult> {
  const supabase = createServerSupabase();

  const { data: post } = await supabase
    .from("posts")
    .select("cover_image_url")
    .eq("id", id)
    .single();

  const { error } = await supabase.from("posts").delete().eq("id", id);

  if (error) {
    console.error("Error eliminando post:", error);
    return { ok: false, error: "No se pudo eliminar el artículo." };
  }

  if (post?.cover_image_url) {
    const path = post.cover_image_url.split("/blog-images/")[1];
    if (path) {
      await supabase.storage.from("blog-images").remove([path]);
    }
  }

  revalidatePath("/admin/blog");
  revalidatePath("/blog");

  return { ok: true };
}

export async function uploadBlogImage(
  formData: FormData,
): Promise<{ ok: boolean; url?: string; error?: string }> {
  const image = formData.get("image");

  if (!(image instanceof File) || image.size === 0) {
    return { ok: false, error: "Selecciona una imagen." };
  }

  const supabase = createServerSupabase();
  const fileName = `content-${crypto.randomUUID()}-${slugifyFileName(image.name)}`;

  const { error: uploadError } = await supabase.storage
    .from("blog-images")
    .upload(fileName, image, {
      contentType: image.type || "image/webp",
      upsert: false,
    });

  if (uploadError) {
    console.error("Error subiendo imagen:", uploadError);
    return { ok: false, error: "No se pudo subir la imagen." };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("blog-images").getPublicUrl(fileName);

  return { ok: true, url: publicUrl };
}
