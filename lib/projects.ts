import { cache } from "react";
import { createBrowserSupabase } from "@/lib/supabase/client";

export type ProjectCategory = "diseño" | "desarrollo" | "audiovisual";
export type FilterKey = "general" | ProjectCategory;

export type ProjectSummary = {
  id: string;
  slug: string;
  title: string;
  tag: string;
  category: ProjectCategory;
  hero_image_url: string;
  position: number;
};

export type ProjectDetail = ProjectSummary & {
  paragraph_1: string;
  paragraph_2: string;
  services: string[];
  video_urls: string[];
  images: string[];
};

export const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "general", label: "General" },
  { key: "diseño", label: "Diseño" },
  { key: "desarrollo", label: "Desarrollo" },
  { key: "audiovisual", label: "Audiovisuales" },
];

export const CATEGORY_LABELS: Record<ProjectCategory, string> = {
  diseño: "Diseño",
  desarrollo: "Desarrollo",
  audiovisual: "Audiovisual",
};

export const CATEGORY_COLORS: Record<ProjectCategory, string> = {
  diseño: "var(--color-magenta)",
  desarrollo: "var(--color-orange)",
  audiovisual: "var(--color-purple)",
};

export const getProjects = cache(async (): Promise<ProjectSummary[]> => {
  const supabase = createBrowserSupabase();
  const { data, error } = await supabase
    .from("projects")
    .select("id, slug, title, tag, category, hero_image_url, position")
    .order("position", { ascending: true });

  if (error) {
    console.error("Error obteniendo proyectos:", error);
    return [];
  }

  return (data ?? []).map((row) => ({
    ...row,
    category: row.category as ProjectCategory,
    position: row.position ?? 0,
  }));
});

export const getProjectBySlug = cache(
  async (slug: string): Promise<ProjectDetail | null> => {
    const supabase = createBrowserSupabase();

    // Una sola consulta con relación embebida en vez de 2 roundtrips secuenciales,
    // envuelta además en React.cache() para no duplicarse entre generateMetadata y Page.
    const { data: project, error } = await supabase
      .from("projects")
      .select(
        "id, slug, title, tag, category, hero_image_url, paragraph_1, paragraph_2, services, video_urls, position, project_images(image_url, created_at)",
      )
      .eq("slug", slug)
      .maybeSingle();

    if (error || !project) {
      if (error) console.error("Error obteniendo proyecto:", error);
      return null;
    }

    const sortedImages = [...(project.project_images ?? [])]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((img) => img.image_url);

    return {
      id: project.id,
      slug: project.slug,
      title: project.title,
      tag: project.tag,
      category: project.category as ProjectCategory,
      hero_image_url: project.hero_image_url,
      paragraph_1: project.paragraph_1,
      paragraph_2: project.paragraph_2,
      services: project.services,
      video_urls: project.video_urls,
      position: project.position ?? 0,
      images: sortedImages,
    };
  },
);
