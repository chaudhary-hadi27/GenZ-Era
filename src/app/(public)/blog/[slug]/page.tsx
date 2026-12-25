import { getBlogPost, getPublishedBlogPosts } from "@/lib/db/queries";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Metadata } from "next";
import { ArrowLeft, FileText } from "lucide-react";
import { sanitizeHtmlContent, safeJsonLd } from "@/lib/sanitize";
import { CopyShareButton } from "@/components/admin/ui/CopyShareButton";

export const revalidate = 300; // Cache for 5 minutes

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPost(slug);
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

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getBlogPost(slug);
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
      
      {/* Clean Header without bluish image washout */}
      <div className="bg-surface border-b border-border">
        <div className="container-pad max-w-4xl mx-auto pt-10 sm:pt-14 pb-8">
          {post.tags && (post.tags as string[]).length > 0 && (
            <div className="flex gap-2 mb-4 flex-wrap">
              {(post.tags as string[]).map((tag) => (
                <span
                  key={tag}
                  className="text-xs font-bold tracking-wider uppercase bg-accent/10 text-accent px-3 py-1 rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-brand leading-tight mb-5">
            {post.title}
          </h1>
          <div className="flex items-center gap-3 text-muted font-medium">
            <div className="w-10 h-10 rounded-full bg-accent/15 text-accent flex items-center justify-center font-bold shrink-0">
              {post.authorName.charAt(0)}
            </div>
            <div>
              <div className="text-brand font-bold text-sm">{post.authorName}</div>
              <div className="text-xs">
                {post.publishedAt &&
                  new Date(post.publishedAt).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
              </div>
            </div>
          </div>

          {post.coverImageUrl && (
            <div className="mt-7 relative w-full h-[260px] sm:h-[380px] md:h-[440px] rounded-2xl overflow-hidden bg-white border border-border shadow-sm">
              <Image
                src={post.coverImageUrl}
                alt={post.title}
                fill
                className="object-contain p-2"
                priority
                sizes="(max-width: 768px) 100vw, 896px"
              />
            </div>
          )}
        </div>
      </div>

      <div className="container-pad max-w-4xl mx-auto py-8 sm:py-10">
        <div className="bg-surface rounded-3xl p-6 sm:p-10 md:p-12 shadow-sm border border-border">
          {/* Main Content */}
          <article 
            className="blog-article"
            dangerouslySetInnerHTML={{ __html: sanitizeHtmlContent(post.content || "") }}
          />

          <div className="mt-12 pt-6 border-t border-border flex items-center justify-between gap-4">
            <Link href="/blog" className="font-bold text-sm text-muted hover:text-accent transition-colors inline-flex items-center gap-2">
              <ArrowLeft className="w-4 h-4" /> Back to all posts
            </Link>
            
            <CopyShareButton path={`/blog/${post.slug}`} label="Share this post" />
          </div>
        </div>

        {/* Related Posts */}
        {relatedPosts.length > 0 && (
          <div className="mt-16">
            <h3 className="text-xl sm:text-2xl font-black text-brand mb-6 border-b border-border pb-3">Read Next</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {relatedPosts.map((related) => (
                <Link key={related.id} href={`/blog/${related.slug}`} className="group flex gap-4 bg-card-bg p-4 rounded-2xl border border-border hover:shadow-xl hover:border-accent/30 transition-all">
                  {related.coverImageUrl ? (
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0">
                      <Image src={related.coverImageUrl} alt={related.title} fill className="object-cover" />
                    </div>
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-glass flex items-center justify-center shrink-0 text-muted">
                      <FileText className="w-6 h-6 opacity-60" />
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
