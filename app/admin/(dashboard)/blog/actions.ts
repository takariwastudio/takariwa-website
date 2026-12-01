"use server";

import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin-guard";
import { sanitizeBlogHtml } from "@/lib/sanitize-html";
import { createServerSupabase } from "@/lib/supabase/server";
import type { TablesUpdate } from "@/lib/supabase/database.types";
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

const VALID_STATUSES: PostStatus[] = ["draft", "published"];

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function slugifyFileName(name: string) {
  return (
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9.]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 80) || "imagen"
  );
}

function parseCategory(value: unknown): PostCategory | null {
  return VALID_CATEGORIES.includes(value as PostCategory)
    ? (value as PostCategory)
    : null;
}

function parseStatus(value: unknown): PostStatus {
  return VALID_STATUSES.includes(value as PostStatus)
    ? (value as PostStatus)
    : "draft";
}

function extractBlogStoragePath(url: string | null | undefined): string | null {
  if (!url) return null;
  const part = url.split("/blog-images/")[1];
  return part ? decodeURIComponent(part.split("?")[0]) : null;
}

function extractInlineBlogStoragePaths(html: string): string[] {
  const paths = new Set<string>();
  const regex = /\/blog-images\/([^"'\s<>?]+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    if (match[1]) paths.add(decodeURIComponent(match[1]));
  }
  return Array.from(paths);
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
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesión expirada. Vuelve a iniciar sesión." };
  }

  const title = formData.get("title")?.toString().trim() ?? "";
  const excerpt = formData.get("excerpt")?.toString().trim() ?? "";
  const category = parseCategory(formData.get("category")?.toString());
  const author =
    formData.get("author")?.toString().trim() || "Takariwa Studio";
  const rawContent = formData.get("content")?.toString() ?? "";
  const content = sanitizeBlogHtml(rawContent);
  const status = parseStatus(formData.get("status")?.toString());
  const cover = formData.get("cover");

  if (!title || !category) {
    return { ok: false, error: "Completa el título y la categoría." };
  }

  const supabase = createServerSupabase();
  const slug = await uniqueSlug(supabase, slugify(title));

  let coverUrl: string | null = null;
  let uploadedCoverPath: string | null = null;

  if (cover instanceof File && cover.size > 0) {
    uploadedCoverPath = `${slug}-cover-${crypto.randomUUID()}-${slugifyFileName(cover.name)}`;

    const { error: uploadError } = await supabase.storage
      .from("blog-images")
      .upload(uploadedCoverPath, cover, {
        contentType: cover.type || "image/webp",
        upsert: false,
      });

    if (uploadError) {
      console.error("Error subiendo portada:", uploadError);
      return { ok: false, error: "No se pudo subir la imagen de portada." };
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("blog-images").getPublicUrl(uploadedCoverPath);

    coverUrl = publicUrl;
  }

  const nowIso = new Date().toISOString();

  const { error: insertError } = await supabase.from("posts").insert({
    slug,
    title,
    excerpt,
    category,
    author,
    content,
    status,
    cover_image_url: coverUrl,
    published_at: status === "published" ? nowIso : null,
    updated_at: nowIso,
  });

  if (insertError) {
    console.error("Error guardando post:", insertError);
    if (uploadedCoverPath) {
      await supabase.storage.from("blog-images").remove([uploadedCoverPath]);
    }
    return { ok: false, error: "No se pudo guardar el artículo." };
  }

  revalidatePath("/admin/blog");
  revalidatePath("/blog");
  revalidatePath(`/blog/${slug}`);
  revalidatePath("/sitemap.xml");

  return { ok: true };
}

export async function updatePost(
  id: string,
  formData: FormData,
): Promise<ActionResult> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesión expirada. Vuelve a iniciar sesión." };
  }

  const title = formData.get("title")?.toString().trim() ?? "";
  const excerpt = formData.get("excerpt")?.toString().trim() ?? "";
  const category = parseCategory(formData.get("category")?.toString());
  const author =
    formData.get("author")?.toString().trim() || "Takariwa Studio";
  const rawContent = formData.get("content")?.toString() ?? "";
  const content = sanitizeBlogHtml(rawContent);
  const status = parseStatus(formData.get("status")?.toString());
  const cover = formData.get("cover");

  if (!title || !category) {
    return { ok: false, error: "Completa el título y la categoría." };
  }

  const supabase = createServerSupabase();

  const { data: existing } = await supabase
    .from("posts")
    .select("slug, published_at, cover_image_url, content")
    .eq("id", id)
    .single();

  if (!existing) {
    return { ok: false, error: "No se encontró el artículo." };
  }

  const nowIso = new Date().toISOString();
  const publishedAt =
    status === "published" ? (existing.published_at ?? nowIso) : null;

  const updates: TablesUpdate<"posts"> = {
    title,
    excerpt,
    category,
    author,
    content,
    status,
    published_at: publishedAt,
    updated_at: nowIso,
  };

  let newCoverPath: string | null = null;

  if (cover instanceof File && cover.size > 0) {
    const slug = existing.slug || id;
    newCoverPath = `${slug}-cover-${crypto.randomUUID()}-${slugifyFileName(cover.name)}`;

    const { error: uploadError } = await supabase.storage
      .from("blog-images")
      .upload(newCoverPath, cover, {
        contentType: cover.type || "image/webp",
        upsert: false,
      });

    if (uploadError) {
      console.error("Error subiendo portada:", uploadError);
      return { ok: false, error: "No se pudo subir la nueva portada." };
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("blog-images").getPublicUrl(newCoverPath);

    updates.cover_image_url = publicUrl;
  }

  const { error } = await supabase.from("posts").update(updates).eq("id", id);

  if (error) {
    console.error("Error actualizando post:", error);
    if (newCoverPath) {
      await supabase.storage.from("blog-images").remove([newCoverPath]);
    }
    return { ok: false, error: "No se pudo actualizar el artículo." };
  }

  const pathsToRemove: string[] = [];

  if (newCoverPath) {
    const oldCoverPath = extractBlogStoragePath(existing.cover_image_url);
    if (oldCoverPath && oldCoverPath !== newCoverPath) {
      pathsToRemove.push(oldCoverPath);
    }
  }

  const previousInlinePaths = extractInlineBlogStoragePaths(existing.content);
  const currentInlinePaths = new Set(extractInlineBlogStoragePaths(content));
  for (const oldPath of previousInlinePaths) {
    if (!currentInlinePaths.has(oldPath)) {
      pathsToRemove.push(oldPath);
    }
  }

  if (pathsToRemove.length > 0) {
    await supabase.storage.from("blog-images").remove(pathsToRemove);
  }

  revalidatePath("/admin/blog");
  revalidatePath(`/admin/blog/${id}`);
  revalidatePath("/blog");
  revalidatePath(`/blog/${existing.slug}`);
  revalidatePath("/sitemap.xml");

  return { ok: true };
}

export async function deletePost(id: string): Promise<ActionResult> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesión expirada. Vuelve a iniciar sesión." };
  }

  const supabase = createServerSupabase();

  const { data: post } = await supabase
    .from("posts")
    .select("slug, cover_image_url, content")
    .eq("id", id)
    .single();

  const { error } = await supabase.from("posts").delete().eq("id", id);

  if (error) {
    console.error("Error eliminando post:", error);
    return { ok: false, error: "No se pudo eliminar el artículo." };
  }

  const pathsToRemove = new Set<string>();
  const coverPath = extractBlogStoragePath(post?.cover_image_url);
  if (coverPath) pathsToRemove.add(coverPath);
  for (const inlinePath of extractInlineBlogStoragePaths(post?.content ?? "")) {
    pathsToRemove.add(inlinePath);
  }

  if (pathsToRemove.size > 0) {
    await supabase.storage
      .from("blog-images")
      .remove(Array.from(pathsToRemove));
  }

  revalidatePath("/admin/blog");
  revalidatePath("/blog");
  if (post?.slug) revalidatePath(`/blog/${post.slug}`);
  revalidatePath("/sitemap.xml");

  return { ok: true };
}

export async function uploadBlogImage(
  formData: FormData,
): Promise<{ ok: boolean; url?: string; error?: string }> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesión expirada. Vuelve a iniciar sesión." };
  }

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
