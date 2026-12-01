import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { getPostBySlug, CATEGORY_COLORS_BLOG } from "@/lib/posts";
import { sanitizeBlogHtml } from "@/lib/sanitize-html";
import { SITE_URL } from "@/lib/site";
import SiteNav from "../../_components/SiteNav";
import SocialLinksBar from "../../_components/SocialLinksBar";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) return { title: "Artículo no encontrado" };

  const description =
    post.excerpt.length > 155
      ? post.excerpt.slice(0, 152) + "..."
      : post.excerpt;

  return {
    title: post.title,
    description,
    openGraph: {
      title: `${post.title} | Takariwa Studio`,
      description,
      url: `${SITE_URL}/blog/${post.slug}`,
      siteName: "Takariwa Studio",
      type: "article",
      publishedTime: post.published_at ?? undefined,
      authors: [post.author],
      images: post.cover_image_url
        ? [
            {
              url: post.cover_image_url,
              width: 1200,
              height: 630,
              alt: post.title,
            },
          ]
        : [],
    },
    twitter: {
      card: "summary_large_image",
      title: `${post.title} | Takariwa Studio`,
      description,
      images: post.cover_image_url ? [post.cover_image_url] : [],
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) notFound();

  return (
    <div className="min-h-dvh bg-ink px-6 pt-6 pb-8 md:px-12 md:pt-10">
      <SiteNav />

      <Link
        href="/blog"
        className="font-body text-[10px] text-paper uppercase transition-colors hover:text-yellow"
      >
        &lt; Volver al blog
      </Link>

      <article className="mt-10 md:mt-20">
        <header className="mb-10 md:mb-16">
          <p
            className="font-body text-[10px] uppercase"
            style={{ color: CATEGORY_COLORS_BLOG[post.category] }}
          >
            {post.category}
          </p>

          <h1 className="mt-3 font-display text-[2.5rem] leading-[0.9] text-paper sm:text-[3.5rem] md:text-[5rem] xl:text-[6rem]">
            {post.title}
          </h1>

          {post.excerpt && (
            <p className="mt-4 max-w-2xl font-body text-base leading-relaxed text-paper/60 md:text-xl">
              {post.excerpt}
            </p>
          )}

          <p className="mt-4 font-body text-[10px] text-paper/40 uppercase">
            {post.author}
            {post.published_at && (
              <>
                {" "}
                ·{" "}
                {new Date(post.published_at).toLocaleDateString("es-VE", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </>
            )}
          </p>

          {post.cover_image_url && (
            <div className="relative mt-8 aspect-[1200/630] w-full overflow-hidden bg-paper">
              <Image
                src={post.cover_image_url}
                alt={post.title}
                fill
                sizes="(max-width: 768px) 100vw, 90vw"
                className="object-cover"
                priority
              />
            </div>
          )}
        </header>

        {/* Contenido HTML generado por Tiptap */}
        <div
          className="prose prose-invert max-w-none font-body
            prose-headings:font-display prose-headings:text-paper
            prose-h2:text-3xl prose-h2:mt-10 prose-h2:mb-4
            prose-h3:text-2xl prose-h3:mt-8 prose-h3:mb-3
            prose-p:text-paper/80 prose-p:leading-relaxed prose-p:mb-4
            prose-strong:text-paper
            prose-a:text-yellow prose-a:no-underline hover:prose-a:underline
            prose-blockquote:border-l-yellow prose-blockquote:text-paper/60
            prose-ul:text-paper/80 prose-ol:text-paper/80
            prose-li:marker:text-yellow
            prose-img:rounded-none prose-img:w-full
            prose-iframe:w-full prose-iframe:aspect-video"
          dangerouslySetInnerHTML={{ __html: sanitizeBlogHtml(post.content) }}
        />
      </article>

      <div className="mt-16 border-t border-paper/20 pt-4 md:mt-24">
        <SocialLinksBar />
      </div>
    </div>
  );
}
