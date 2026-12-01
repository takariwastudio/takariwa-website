import Link from "next/link";
import Image from "next/image";
import { getPosts, POST_CATEGORIES, CATEGORY_COLORS_BLOG } from "@/lib/posts";
import SiteNav from "../_components/SiteNav";
import SocialLinksBar from "../_components/SocialLinksBar";

export const dynamic = "force-dynamic";

export default async function BlogPage() {
  const posts = await getPosts();

  return (
    <div className="min-h-dvh bg-ink px-6 pt-6 pb-8 md:px-12 md:pt-10">
      <SiteNav />

      <header className="mt-10 md:mt-20">
        <p className="font-body text-[10px] leading-[0.95] text-yellow uppercase">
          Nuestras ideas
        </p>
        <div className="mt-3 w-[171px] border-t border-yellow" />
        <h1 className="mt-6 font-display text-[2.5rem] leading-[0.9] text-paper sm:text-[3.5rem] md:text-[5rem]">
          Blog
        </h1>
        <p className="mt-3 max-w-xl font-body text-sm leading-relaxed text-paper/60">
          Diseño, desarrollo, audiovisual y lo que pasa por la cabeza del
          estudio. Sin filtro.
        </p>
      </header>

      {posts.length > 0 && (
        <nav className="mt-8 flex flex-wrap gap-x-6 gap-y-2 md:mt-10">
          {POST_CATEGORIES.map((cat) => (
            <span
              key={cat.key}
              className="font-body text-[10px] uppercase"
              style={{ color: CATEGORY_COLORS_BLOG[cat.key] }}
            >
              {cat.label}
            </span>
          ))}
        </nav>
      )}

      {posts.length === 0 ? (
        <p className="mt-16 font-body text-sm text-paper/40 uppercase">
          Pronto llegan los primeros artículos.
        </p>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 md:mt-10 lg:grid-cols-3">
          {posts.map((post) => (
            <Link
              key={post.id}
              href={`/blog/${post.slug}`}
              className="group flex flex-col gap-3 transition-opacity hover:opacity-90"
            >
              <div className="relative aspect-[1200/630] w-full overflow-hidden bg-paper">
                {post.cover_image_url ? (
                  <Image
                    src={post.cover_image_url}
                    alt={post.title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="h-full w-full bg-paper/20" />
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <p
                  className="font-body text-[10px] uppercase"
                  style={{ color: CATEGORY_COLORS_BLOG[post.category] }}
                >
                  {post.category}
                </p>
                <h2 className="font-display text-xl leading-tight text-paper group-hover:text-yellow transition-colors sm:text-2xl">
                  {post.title}
                </h2>
                {post.excerpt && (
                  <p className="font-body text-xs leading-relaxed text-paper/60 line-clamp-2">
                    {post.excerpt}
                  </p>
                )}
                <p className="font-body text-[10px] text-paper/40 uppercase">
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
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-16 border-t border-paper/20 pt-4 md:mt-24">
        <SocialLinksBar />
      </div>
    </div>
  );
}
