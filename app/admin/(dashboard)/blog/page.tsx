import type { Metadata } from "next";
import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import type { PostSummary } from "@/lib/posts";
import { CreatePostForm } from "./CreatePostForm";
import { DeletePostButton } from "./DeletePostButton";

export const metadata: Metadata = {
  title: "Blog | Admin",
};

export default async function AdminBlogPage() {
  const supabase = createServerSupabase();
  const { data: posts, error } = await supabase
    .from("posts")
    .select(
      "id, slug, title, excerpt, cover_image_url, category, author, published_at, status",
    )
    .order("created_at", { ascending: false })
    .returns<PostSummary[]>();

  if (error) {
    console.error("Error obteniendo posts:", error);
  }

  return (
    <div className="px-4 py-6 sm:px-6 md:px-8 md:py-10">
      <p className="font-body text-[0.7rem] tracking-[0.2em] text-accent uppercase">
        Takariwa Studio
      </p>
      <h1 className="font-display mt-1 mb-2 text-3xl tracking-wide text-foreground sm:text-4xl">
        Blog
      </h1>
      <p className="mb-6 font-body text-sm text-muted-foreground md:mb-8">
        Crea y gestiona los artículos del blog. Los borradores no son visibles
        en el sitio hasta que los publiques.
      </p>

      <CreatePostForm />

      <div className="mt-6 flex flex-col gap-3">
        {(posts ?? []).map((post) => (
          <div
            key={post.id}
            className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4"
          >
            <Link
              href={`/admin/blog/${post.id}`}
              className="flex min-w-0 flex-1 items-center gap-4"
            >
              {post.cover_image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={post.cover_image_url}
                  alt={post.title}
                  className="h-14 w-24 shrink-0 rounded bg-background object-cover"
                />
              ) : (
                <div className="h-14 w-24 shrink-0 rounded bg-muted" />
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate font-body text-sm font-semibold text-foreground">
                    {post.title}
                  </p>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 font-body text-[10px] uppercase ${
                      post.status === "published"
                        ? "bg-green-500/20 text-green-400"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {post.status === "published" ? "Publicado" : "Borrador"}
                  </span>
                </div>
                <p className="truncate font-body text-xs text-muted-foreground">
                  {post.category} · {post.author}
                </p>
              </div>
            </Link>

            <DeletePostButton id={post.id} title={post.title} />
          </div>
        ))}

        {(posts ?? []).length === 0 && (
          <p className="font-body text-sm text-muted-foreground">
            Todavía no hay artículos creados.
          </p>
        )}
      </div>
    </div>
  );
}
