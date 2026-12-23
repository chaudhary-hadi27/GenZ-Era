import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, FileEdit, FileText, Search } from "lucide-react";
import { getAllBlogPosts } from "@/lib/db/queries";
import { BlogFormClient } from "@/components/admin/BlogFormClient";
import { BlogActionsClient } from "@/components/admin/BlogActionsClient";
import { MetricCard } from "@/components/admin/charts/MetricCard";
import { CopyShareButton } from "@/components/admin/ui/CopyShareButton";

export const revalidate = 0;

export default async function AdminBlogPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const params = await searchParams;
  const statusFilter = params?.status ?? "all";
  const query = (params?.q ?? "").trim().toLowerCase();

  const posts = await getAllBlogPosts();
  const publishedCount = posts.filter((p) => p.isPublished).length;
  const draftCount = posts.filter((p) => !p.isPublished).length;

  const filteredPosts = posts.filter((p) => {
    if (statusFilter === "published" && !p.isPublished) return false;
    if (statusFilter === "draft" && p.isPublished) return false;
    if (query) {
      const matchTitle = p.title.toLowerCase().includes(query);
      const matchSlug = p.slug.toLowerCase().includes(query);
      if (!matchTitle && !matchSlug) return false;
    }
    return true;
  });

  return (
    <div className="p-3 md:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 md:mb-8">
        <div>
          <h1 className="font-display font-bold text-xl md:text-2xl text-brand">
            Blog Management
          </h1>
          <p className="text-muted text-xs md:text-sm mt-1">
            SEO content, updates, and community posts.
          </p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <BlogFormClient />
        </div>
      </div>

      {/* Shared clickable stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 mb-6 md:mb-8">
        <MetricCard
          label="Total Posts"
          value={posts.length}
          icon={FileText}
          href="/admin/blog"
          active={statusFilter === "all" && !query}
        />
        <MetricCard
          label="Published"
          value={publishedCount}
          icon={CheckCircle2}
          tone="success"
          href="/admin/blog?status=published"
          active={statusFilter === "published"}
        />
        <MetricCard
          label="Drafts"
          value={draftCount}
          icon={FileEdit}
          tone="warning"
          href="/admin/blog?status=draft"
          active={statusFilter === "draft"}
        />
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden border border-border shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-4 sm:px-5 py-3 sm:py-4 border-b border-border gap-3">
          <h2 className="font-bold text-base text-brand">
            All Posts ({filteredPosts.length})
          </h2>
          <form action="/admin/blog" method="get" className="flex items-center gap-2 w-full sm:w-auto">
            {statusFilter !== "all" && (
              <input type="hidden" name="status" value={statusFilter} />
            )}
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                name="q"
                defaultValue={params?.q ?? ""}
                placeholder="Search posts…"
                className="input w-full sm:w-56 pl-9 py-1.5 text-sm"
              />
            </div>
            {(query || statusFilter !== "all") && (
              <Link
                href="/admin/blog"
                className="text-xs font-semibold text-muted hover:text-text px-2"
              >
                Reset
              </Link>
            )}
          </form>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Post</th>
                <th>Author</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPosts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-muted">
                    {posts.length === 0
                      ? "No posts yet. Click \"+ Add Post\" to start writing."
                      : "No posts match this filter."}
                  </td>
                </tr>
              ) : (
                filteredPosts.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        {p.coverImageUrl ? (
                          <div className="w-10 h-10 rounded-xl bg-surface border border-border overflow-hidden shrink-0 relative">
                            <Image
                              src={p.coverImageUrl}
                              alt={p.title}
                              fill
                              className="object-cover"
                              sizes="40px"
                            />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-surface border border-border flex items-center justify-center shrink-0 text-muted">
                            <FileText className="w-4 h-4" />
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-sm max-w-[200px] md:max-w-xs truncate">
                            {p.title}
                          </div>
                          <div className="text-xs text-muted max-w-[200px] md:max-w-xs truncate">
                            {p.slug}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="text-sm text-muted">{p.authorName}</td>
                    <td>
                      <span className={p.isPublished ? "pill-delivered" : "pill-pending"}>
                        {p.isPublished ? "Live" : "Draft"}
                      </span>
                    </td>
                    <td className="text-sm text-muted">
                      {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : "—"}
                    </td>
                    <td>
                      <div className="flex items-center gap-1.5">
                        {p.isPublished && (
                          <CopyShareButton
                            path={`/blog/${p.slug}`}
                            label="Copy post link"
                          />
                        )}
                        <BlogActionsClient post={p} />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
