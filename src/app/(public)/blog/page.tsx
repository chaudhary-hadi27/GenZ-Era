import { getPublishedBlogPosts, getBrandSettings } from "@/lib/db/queries";
import Image from "next/image";
import Link from "next/link";
import { Metadata } from "next";
import { FileText } from "lucide-react";
import { safeJsonLd } from "@/lib/sanitize";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getBrandSettings();
  return {
    title: `Blog | ${s.name}`,
    description: `Read the latest tips, tricks, and product news on ${s.name}.`,
  };
}

export const revalidate = 300; // Cache for 5 minutes

export default async function BlogPage() {
  const [posts, settings] = await Promise.all([
    getPublishedBlogPosts(20, 0),
    getBrandSettings()
  ]);

  // Generate JSON-LD for SEO
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "name": `${settings.name} Blog`,
    "description": `Read the latest tips, tricks, and product news on ${settings.name}.`,
    "blogPost": posts.map((p) => ({
      "@type": "BlogPosting",
      "headline": p.title,
      "datePublished": p.publishedAt,
      "dateModified": p.updatedAt,
      "url": `${process.env.NEXT_PUBLIC_SITE_URL || ''}/blog/${p.slug}`,
    }))
  };

  return (
    <div className="container-pad py-10 sm:py-12 max-w-6xl mx-auto">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      
      <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-brand mb-3">The {settings.name} Blog</h1>
        <p className="text-muted text-base sm:text-lg">Tips, updates, and deep dives to level up your shopping game.</p>
      </div>

      {posts.length === 0 ? (
        <div className="text-center py-20 bg-surface rounded-2xl border border-border max-w-xl mx-auto">
          <FileText className="w-10 h-10 text-muted mx-auto mb-3 opacity-60" />
          <p className="text-lg text-muted font-medium">No posts published yet. Check back soon!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {posts.map((post) => (
            <Link key={post.id} href={`/blog/${post.slug}`} className="group h-full flex flex-col bg-surface rounded-2xl border border-border overflow-hidden hover:shadow-xl hover:border-accent/30 transition-all">
              {post.coverImageUrl ? (
                <div className="relative h-48 w-full bg-slate-100 overflow-hidden">
                  <Image 
                    src={post.coverImageUrl} 
                    alt={post.title} 
                    fill 
                    className="object-cover group-hover:scale-105 transition-transform duration-500" 
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  />
                </div>
              ) : (
                <div className="h-48 w-full bg-gradient-to-br from-brand/5 to-accent/5 flex items-center justify-center text-muted">
                  <FileText className="w-10 h-10 opacity-50" />
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex gap-2 mb-3 flex-wrap">
                  {post.tags && (post.tags as string[]).slice(0, 2).map((tag) => (
                    <span key={tag} className="text-[10px] font-bold tracking-wider uppercase bg-brand/5 text-brand px-2 py-0.5 rounded-full">
                      {tag}
                    </span>
                  ))}
                </div>
                <h2 className="text-xl font-bold text-brand group-hover:text-accent transition-colors leading-tight mb-2">
                  {post.title}
                </h2>
                <p className="text-sm text-muted line-clamp-3 mb-4 flex-1">
                  {post.excerpt || "Read more about this topic in our latest article."}
                </p>
                <div className="flex items-center justify-between text-xs font-semibold text-muted pt-4 border-t border-border mt-auto">
                  <span>{post.authorName}</span>
                  {post.publishedAt && (
                    <span>{new Date(post.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
