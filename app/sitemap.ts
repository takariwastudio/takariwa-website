import type { MetadataRoute } from "next";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/trabajos`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/blog`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];

  try {
    const supabase = createBrowserSupabase();
    const [{ data: projects }, { data: posts }] = await Promise.all([
      supabase
        .from("projects")
        .select("slug, created_at")
        .order("position", { ascending: true }),
      supabase
        .from("posts")
        .select("slug, published_at, updated_at")
        .eq("status", "published")
        .order("published_at", { ascending: false }),
    ]);

    const projectRoutes: MetadataRoute.Sitemap = (projects ?? []).map((p) => ({
      url: `${SITE_URL}/trabajos/${p.slug}`,
      lastModified: p.created_at ? new Date(p.created_at) : now,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    const postRoutes: MetadataRoute.Sitemap = (posts ?? []).map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: new Date(
        post.updated_at ?? post.published_at ?? now.toISOString(),
      ),
      changeFrequency: "monthly",
      priority: 0.7,
    }));

    return [...staticRoutes, ...projectRoutes, ...postRoutes];
  } catch {
    return staticRoutes;
  }
}
