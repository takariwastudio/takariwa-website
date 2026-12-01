"use server";

import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin-guard";
import { createServerSupabase } from "@/lib/supabase/server";
import type { TablesUpdate } from "@/lib/supabase/database.types";
import type { ProjectCategory } from "@/lib/projects";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

const VALID_CATEGORIES: ProjectCategory[] = [
  "diseño",
  "desarrollo",
  "audiovisual",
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

function parseLines(raw: string) {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

async function uniqueSlug(
  supabase: ReturnType<typeof createServerSupabase>,
  base: string,
) {
  const root = base || "proyecto";
  let candidate = root;

  for (let attempt = 2; attempt <= 20; attempt++) {
    const { data } = await supabase
      .from("projects")
      .select("id")
      .eq("slug", candidate)
      .maybeSingle();

    if (!data) return candidate;
    candidate = `${root}-${attempt}`;
  }

  return `${root}-${crypto.randomUUID().slice(0, 6)}`;
}

function parseCategory(value: unknown): ProjectCategory | null {
  return VALID_CATEGORIES.includes(value as ProjectCategory)
    ? (value as ProjectCategory)
    : null;
}

function extractProjectStoragePath(url: string | null | undefined): string | null {
  if (!url) return null;
  const part = url.split("/project-images/")[1];
  return part ? decodeURIComponent(part) : null;
}

export async function createProject(formData: FormData): Promise<ActionResult> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesión expirada. Vuelve a iniciar sesión." };
  }

  const title = formData.get("title")?.toString().trim() ?? "";
  const tag = formData.get("tag")?.toString().trim() ?? "";
  const category = parseCategory(formData.get("category")?.toString());
  const paragraph1 = formData.get("paragraph_1")?.toString().trim() ?? "";
  const paragraph2 = formData.get("paragraph_2")?.toString().trim() ?? "";
  const services = parseLines(formData.get("services")?.toString() ?? "");
  const videoUrls = parseLines(formData.get("video_urls")?.toString() ?? "");
  const hero = formData.get("hero");

  if (!title || !tag || !category) {
    return { ok: false, error: "Completa nombre, tag y categoría." };
  }

  if (!(hero instanceof File) || hero.size === 0) {
    return { ok: false, error: "Selecciona una imagen de hero." };
  }

  const supabase = createServerSupabase();
  const slug = await uniqueSlug(supabase, slugify(title));

  const heroFileName = `${slug}/hero-${crypto.randomUUID()}-${slugifyFileName(hero.name)}`;

  const { error: uploadError } = await supabase.storage
    .from("project-images")
    .upload(heroFileName, hero, {
      contentType: hero.type || "image/webp",
      upsert: false,
    });

  if (uploadError) {
    console.error("Error subiendo hero:", uploadError);
    return { ok: false, error: "No se pudo subir la imagen de hero." };
  }

  const {
    data: { publicUrl: heroUrl },
  } = supabase.storage.from("project-images").getPublicUrl(heroFileName);

  const { error: insertError } = await supabase.from("projects").insert({
    slug,
    title,
    tag,
    category,
    hero_image_url: heroUrl,
    paragraph_1: paragraph1,
    paragraph_2: paragraph2,
    services,
    video_urls: videoUrls,
  });

  if (insertError) {
    console.error("Error guardando proyecto:", insertError);
    await supabase.storage.from("project-images").remove([heroFileName]);
    return { ok: false, error: "No se pudo guardar el proyecto." };
  }

  revalidatePath("/admin/trabajos");
  revalidatePath("/");
  revalidatePath("/trabajos");
  revalidatePath(`/trabajos/${slug}`);
  revalidatePath("/sitemap.xml");

  return { ok: true };
}

export async function updateProject(
  id: string,
  formData: FormData,
): Promise<ActionResult> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesión expirada. Vuelve a iniciar sesión." };
  }

  const title = formData.get("title")?.toString().trim() ?? "";
  const tag = formData.get("tag")?.toString().trim() ?? "";
  const category = parseCategory(formData.get("category")?.toString());
  const paragraph1 = formData.get("paragraph_1")?.toString().trim() ?? "";
  const paragraph2 = formData.get("paragraph_2")?.toString().trim() ?? "";
  const services = parseLines(formData.get("services")?.toString() ?? "");
  const videoUrls = parseLines(formData.get("video_urls")?.toString() ?? "");
  const hero = formData.get("hero");

  if (!title || !tag || !category) {
    return { ok: false, error: "Completa nombre, tag y categoría." };
  }

  const supabase = createServerSupabase();

  const { data: existing } = await supabase
    .from("projects")
    .select("slug, hero_image_url")
    .eq("id", id)
    .single();

  if (!existing) {
    return { ok: false, error: "No se encontró el proyecto." };
  }

  const updates: TablesUpdate<"projects"> = {
    title,
    tag,
    category,
    paragraph_1: paragraph1,
    paragraph_2: paragraph2,
    services,
    video_urls: videoUrls,
  };

  let newHeroPath: string | null = null;

  if (hero instanceof File && hero.size > 0) {
    const slug = existing.slug || id;
    newHeroPath = `${slug}/hero-${crypto.randomUUID()}-${slugifyFileName(hero.name)}`;

    const { error: uploadError } = await supabase.storage
      .from("project-images")
      .upload(newHeroPath, hero, {
        contentType: hero.type || "image/webp",
        upsert: false,
      });

    if (uploadError) {
      console.error("Error subiendo hero:", uploadError);
      return { ok: false, error: "No se pudo subir la nueva imagen de hero." };
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("project-images").getPublicUrl(newHeroPath);

    updates.hero_image_url = publicUrl;
  }

  const { error } = await supabase
    .from("projects")
    .update(updates)
    .eq("id", id);

  if (error) {
    console.error("Error actualizando proyecto:", error);
    if (newHeroPath) {
      await supabase.storage.from("project-images").remove([newHeroPath]);
    }
    return { ok: false, error: "No se pudo actualizar el proyecto." };
  }

  if (newHeroPath) {
    const oldHeroPath = extractProjectStoragePath(existing.hero_image_url);
    if (oldHeroPath && oldHeroPath !== newHeroPath) {
      await supabase.storage.from("project-images").remove([oldHeroPath]);
    }
  }

  revalidatePath("/admin/trabajos");
  revalidatePath(`/admin/trabajos/${id}`);
  revalidatePath("/");
  revalidatePath("/trabajos");
  revalidatePath(`/trabajos/${existing.slug}`);

  return { ok: true };
}

export async function deleteProject(id: string): Promise<ActionResult> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesión expirada. Vuelve a iniciar sesión." };
  }

  const supabase = createServerSupabase();

  const { data: project } = await supabase
    .from("projects")
    .select("slug, hero_image_url")
    .eq("id", id)
    .single();

  const { data: images } = await supabase
    .from("project_images")
    .select("image_url")
    .eq("project_id", id);

  const { error } = await supabase.from("projects").delete().eq("id", id);

  if (error) {
    console.error("Error eliminando proyecto:", error);
    return { ok: false, error: "No se pudo eliminar el proyecto." };
  }

  const paths = [
    project?.hero_image_url,
    ...(images ?? []).map((row) => row.image_url),
  ]
    .map((url) => extractProjectStoragePath(url))
    .filter((path): path is string => Boolean(path));

  if (paths.length > 0) {
    await supabase.storage.from("project-images").remove(paths);
  }

  revalidatePath("/admin/trabajos");
  revalidatePath("/");
  revalidatePath("/trabajos");
  if (project?.slug) revalidatePath(`/trabajos/${project.slug}`);
  revalidatePath("/sitemap.xml");

  return { ok: true };
}

export async function addProjectImages(
  projectId: string,
  formData: FormData,
): Promise<ActionResult> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesión expirada. Vuelve a iniciar sesión." };
  }

  const files = formData
    .getAll("images")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  if (files.length === 0) {
    return { ok: false, error: "Selecciona al menos una imagen." };
  }

  const supabase = createServerSupabase();

  const { data: project } = await supabase
    .from("projects")
    .select("slug")
    .eq("id", projectId)
    .single();

  const slug = project?.slug ?? projectId;

  const uploadedPaths: string[] = [];
  const rows: { project_id: string; image_url: string }[] = [];

  for (const file of files) {
    const fileName = `${slug}/${crypto.randomUUID()}-${slugifyFileName(file.name)}`;

    const { error: uploadError } = await supabase.storage
      .from("project-images")
      .upload(fileName, file, {
        contentType: file.type || "image/webp",
        upsert: false,
      });

    if (uploadError) {
      console.error("Error subiendo imagen de galería:", uploadError);
      if (uploadedPaths.length > 0) {
        await supabase.storage.from("project-images").remove(uploadedPaths);
      }
      return { ok: false, error: `No se pudo subir "${file.name}".` };
    }

    uploadedPaths.push(fileName);

    const {
      data: { publicUrl },
    } = supabase.storage.from("project-images").getPublicUrl(fileName);

    rows.push({ project_id: projectId, image_url: publicUrl });
  }

  const { error: insertError } = await supabase
    .from("project_images")
    .insert(rows);

  if (insertError) {
    console.error("Error guardando imágenes de galería:", insertError);
    await supabase.storage.from("project-images").remove(uploadedPaths);
    return { ok: false, error: "No se pudieron guardar las imágenes." };
  }

  revalidatePath(`/admin/trabajos/${projectId}`);
  revalidatePath("/trabajos");
  if (project?.slug) revalidatePath(`/trabajos/${project.slug}`);

  return { ok: true };
}

export async function deleteProjectImage(
  imageId: string,
  projectId: string,
  imageUrl: string,
): Promise<ActionResult> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesión expirada. Vuelve a iniciar sesión." };
  }

  const supabase = createServerSupabase();

  const { data: project } = await supabase
    .from("projects")
    .select("slug")
    .eq("id", projectId)
    .maybeSingle();

  const { error } = await supabase
    .from("project_images")
    .delete()
    .eq("id", imageId);

  if (error) {
    console.error("Error eliminando imagen:", error);
    return { ok: false, error: "No se pudo eliminar la imagen." };
  }

  const path = extractProjectStoragePath(imageUrl);
  if (path) {
    await supabase.storage.from("project-images").remove([path]);
  }

  revalidatePath(`/admin/trabajos/${projectId}`);
  revalidatePath("/trabajos");
  if (project?.slug) revalidatePath(`/trabajos/${project.slug}`);

  return { ok: true };
}

export async function reorderProjects(
  orderedIds: string[],
): Promise<ActionResult> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Sesión expirada. Vuelve a iniciar sesión." };
  }

  if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
    return { ok: false, error: "Lista de proyectos inválida." };
  }

  const supabase = createServerSupabase();

  const updates = orderedIds.map((id, index) =>
    supabase
      .from("projects")
      .update({ position: index + 1 })
      .eq("id", id),
  );

  const results = await Promise.all(updates);
  const failed = results.find((r) => r.error);

  if (failed?.error) {
    console.error("Error reordenando proyectos:", failed.error);
    return { ok: false, error: "No se pudo guardar el orden." };
  }

  revalidatePath("/admin/trabajos");
  revalidatePath("/");
  revalidatePath("/trabajos");

  return { ok: true };
}
