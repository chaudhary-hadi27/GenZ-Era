import { getAllBlogPosts } from "@/lib/db/queries";
import { BlogFormClient } from "@/components/admin/BlogFormClient";
import { BlogActionsClient } from "@/components/admin/BlogActionsClient";
import Image from "next/image";

export default async function AdminBlogPage() {
  const posts = await getAllBlogPosts();

  return (
    <div className="p-3 md:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 md:mb-8">
        <div>
          <h1 className="font-display font-bold text-xl md:text-2xl text-brand">Blog Management</h1>
          <p className="text-muted text-xs md:text-sm mt-1">SEO content, updates, and community posts.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <BlogFormClient />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 mb-6 md:mb-8">
        <div className="card-sm">
          <span className="text-xl">📝</span>
          <div className="font-display font-bold text-2xl text-brand mt-1">{posts.length}</div>
          <div className="text-xs text-muted">Total Posts</div>
        </div>
        <div className="card-sm">
          <span className="text-xl">✅</span>
          <div className="font-display font-bold text-2xl text-brand mt-1">{posts.filter(p => p.isPublished).length}</div>
          <div className="text-xs text-muted">Published</div>
        </div>
        <div className="card-sm">
          <span className="text-xl">✍️</span>
          <div className="font-display font-bold text-2xl text-brand mt-1">{posts.filter(p => !p.isPublished).length}</div>
          <div className="text-xs text-muted">Drafts</div>
        </div>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden border border-border shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-4 sm:px-5 py-3 sm:py-4 border-b border-border gap-3">
          <h2 className="font-bold text-base text-brand">All Posts</h2>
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
              {posts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-muted">
                    No posts yet. Click &ldquo;+ Add Post&rdquo; to start writing.
                  </td>
                </tr>
              ) : (
                posts.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        {p.coverImageUrl ? (
                          <div className="w-10 h-10 rounded-xl bg-surface border border-border overflow-hidden shrink-0 relative">
                            <Image src={p.coverImageUrl} alt={p.title} fill className="object-cover" sizes="40px" />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                            <span className="text-sm">📝</span>
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-sm max-w-[200px] md:max-w-xs truncate">{p.title}</div>
                          <div className="text-xs text-muted max-w-[200px] md:max-w-xs truncate">{p.slug}</div>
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
                      <BlogActionsClient post={p} />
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
