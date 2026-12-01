import { cache } from "react";
import { createBrowserSupabase } from "@/lib/supabase/client";

export type PostCategory =
  | "diseño"
  | "desarrollo"
  | "audiovisual"
  | "opinión"
  | "casos de estudio";

export type PostStatus = "draft" | "published";

export type PostSummary = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover_image_url: string | null;
  category: PostCategory;
  author: string;
  published_at: string | null;
  status: PostStatus;
};

export type PostDetail = PostSummary & {
  content: string;
  created_at: string;
  updated_at: string;
};

export const POST_CATEGORIES: { key: PostCategory; label: string }[] = [
  { key: "diseño", label: "Diseño" },
  { key: "desarrollo", label: "Desarrollo" },
  { key: "audiovisual", label: "Audiovisual" },
  { key: "opinión", label: "Opinión" },
  { key: "casos de estudio", label: "Casos de estudio" },
];

export const CATEGORY_COLORS_BLOG: Record<PostCategory, string> = {
  diseño: "var(--color-magenta)",
  desarrollo: "var(--color-orange)",
  audiovisual: "var(--color-purple)",
  opinión: "var(--color-yellow)",
  "casos de estudio": "var(--color-blue)",
};

export const getPosts = cache(async (): Promise<PostSummary[]> => {
  const supabase = createBrowserSupabase();
  const { data, error } = await supabase
    .from("posts")
    .select(
      "id, slug, title, excerpt, cover_image_url, category, author, published_at, status",
    )
    .eq("status", "published")
    .order("published_at", { ascending: false });

  if (error) {
    console.error("Error obteniendo posts:", error);
    return [];
  }

  return (data ?? []) as PostSummary[];
});

export const getPostBySlug = cache(
  async (slug: string): Promise<PostDetail | null> => {
    const supabase = createBrowserSupabase();

    const { data, error } = await supabase
      .from("posts")
      .select(
        "id, slug, title, excerpt, cover_image_url, category, author, published_at, status, content, created_at, updated_at",
      )
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (error || !data) {
      if (error) console.error("Error obteniendo post:", error);
      return null;
    }

    return data as PostDetail;
  },
);
