import { getBlogPost, getPublishedBlogPosts } from "@/lib/db/queries";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Metadata } from "next";
import { sanitizeHtmlContent, safeJsonLd } from "@/lib/sanitize";

export const revalidate = 300; // Cache for 5 minutes

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const post = await getBlogPost(params.slug);
  if (!post || !post.isPublished) return { title: "Post Not Found" };

  return {
    title: post.metaTitle || `${post.title} | ShopOS Blog`,
    description: post.metaDescription || post.excerpt,
    openGraph: {
      type: "article",
      title: post.metaTitle || post.title,
      description: post.metaDescription || post.excerpt || "",
      ...(post.coverImageUrl && {
        images: [{ url: post.coverImageUrl }],
      }),
    },
  };
}

export default async function BlogPostPage({ params }: { params: { slug: string } }) {
  const post = await getBlogPost(params.slug);
  if (!post || !post.isPublished) notFound();

  // Fetch recent posts for the "Related" section
  const recentPosts = await getPublishedBlogPosts(3, 0);
  const relatedPosts = recentPosts.filter((p) => p.id !== post.id).slice(0, 2);

  // Generate JSON-LD for SEO
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": post.title,
    "description": post.metaDescription || post.excerpt,
    "author": {
      "@type": "Person",
      "name": post.authorName,
    },
    "datePublished": post.publishedAt,
    "dateModified": post.updatedAt,
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `${process.env.NEXT_PUBLIC_SITE_URL || ''}/blog/${post.slug}`,
    },
    ...(post.coverImageUrl && { "image": post.coverImageUrl }),
    "keywords": (post.tags as string[])?.join(", "),
  };

  return (
    <div className="bg-surface relative">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      
      {/* Hero Section */}
      <div className="relative w-full bg-brand overflow-hidden">
        {post.coverImageUrl && (
          <div className="absolute inset-0 opacity-40">
            <Image 
              src={post.coverImageUrl} 
              alt={post.title} 
              fill 
              className="object-cover"
              priority
              sizes="100vw"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-brand via-brand/80 to-transparent" />
          </div>
        )}
        <div className="relative container max-w-4xl pt-32 pb-20 px-6">
          <div className="flex gap-2 mb-6 flex-wrap">
            {post.tags && (post.tags as string[]).map((tag) => (
              <span key={tag} className="text-xs font-bold tracking-wider uppercase bg-white/10 text-white px-3 py-1 rounded-full backdrop-blur-sm">
                {tag}
              </span>
            ))}
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white leading-tight mb-6">
            {post.title}
          </h1>
          <div className="flex items-center gap-4 text-white/80 font-medium">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center font-bold text-white shrink-0">
              {post.authorName.charAt(0)}
            </div>
            <div>
              <div className="text-white font-bold">{post.authorName}</div>
              <div className="text-sm">
                {post.publishedAt && new Date(post.publishedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container max-w-4xl px-6 py-12">
        <div className="bg-surface -mt-24 relative z-10 rounded-3xl p-8 md:p-12 shadow-2xl shadow-brand/5 border border-border">
          {/* Main Content */}
          <article 
            className="prose prose-lg md:prose-xl prose-slate max-w-none 
              prose-headings:font-black prose-headings:text-brand 
              prose-a:text-accent hover:prose-a:text-brand prose-a:transition-colors
              prose-img:rounded-2xl prose-img:border prose-img:border-border"
            dangerouslySetInnerHTML={{ __html: sanitizeHtmlContent(post.content || "") }}
          />

          <div className="mt-16 pt-8 border-t border-border flex items-center justify-between">
            <Link href="/blog" className="font-bold text-muted hover:text-accent transition-colors flex items-center gap-2">
              ← Back to all posts
            </Link>
            
            <div className="flex gap-4">
              {/* Share placeholder */}
              <button className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-brand hover:bg-brand hover:text-white transition-colors">
                <span className="text-sm">↗</span>
              </button>
            </div>
          </div>
        </div>

        {/* Related Posts */}
        {relatedPosts.length > 0 && (
          <div className="mt-20">
            <h3 className="text-2xl font-black text-brand mb-8 border-b border-border pb-4">Read Next</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {relatedPosts.map((related) => (
                <Link key={related.id} href={`/blog/${related.slug}`} className="group flex gap-4 bg-card-bg p-4 rounded-2xl border border-border hover:shadow-xl hover:border-accent/30 transition-all">
                  {related.coverImageUrl ? (
                    <div className="relative w-24 h-24 rounded-xl overflow-hidden shrink-0">
                      <Image src={related.coverImageUrl} alt={related.title} fill className="object-cover" />
                    </div>
                  ) : (
                    <div className="w-24 h-24 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                      <span className="text-2xl">📝</span>
                    </div>
                  )}
                  <div className="flex flex-col justify-center">
                    <h4 className="font-bold text-brand group-hover:text-accent transition-colors line-clamp-2 mb-2">
                      {related.title}
                    </h4>
                    <span className="text-xs text-muted font-medium">
                      {related.publishedAt && new Date(related.publishedAt).toLocaleDateString()}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
