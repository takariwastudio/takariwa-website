import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import type { PostCategory, PostStatus } from "@/lib/posts";
import { EditPostForm } from "./EditPostForm";

export const metadata: Metadata = {
  title: "Editar artículo | Admin",
};

type PostRow = {
  id: string;
  title: string;
  excerpt: string;
  category: PostCategory;
  author: string;
  content: string;
  status: PostStatus;
};

export default async function AdminEditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = createServerSupabase();

  const { data: post, error } = await supabase
    .from("posts")
    .select("id, title, excerpt, category, author, content, status")
    .eq("id", id)
    .single<PostRow>();

  if (error || !post) {
    if (error) console.error("Error obteniendo post:", error);
    notFound();
  }

  return (
    <div className="px-4 py-6 sm:px-6 md:px-8 md:py-10">
      <Link
        href="/admin/blog"
        className="mb-4 flex items-center gap-1.5 font-body text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Volver al blog
      </Link>

      <h1 className="font-display mb-6 text-3xl tracking-wide text-foreground sm:text-4xl">
        {post.title}
      </h1>

      <EditPostForm
        id={post.id}
        title={post.title}
        excerpt={post.excerpt}
        category={post.category}
        author={post.author}
        content={post.content}
        status={post.status}
      />
    </div>
  );
}
