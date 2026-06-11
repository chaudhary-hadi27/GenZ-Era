"use client";

import { BlogPost } from "@/lib/db/schema";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";

interface Props {
  post?: BlogPost;
}

export function BlogFormClient({ post }: Props) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [coverImagePreview, setCoverImagePreview] = useState<string>(post?.coverImageUrl || "");
  const [uploadingImage, setUploadingImage] = useState(false);

  const isEdit = !!post;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    
    try {
      let finalImageUrl = coverImagePreview;

      if (coverImageFile) {
        setUploadingImage(true);
        const fd = new FormData();
        fd.append("file", coverImageFile);
        fd.append("type", "blog");
        const uploadRes = await fetch("/api/upload", { method: "POST", body: fd });
        if (uploadRes.ok) {
          const udata = await uploadRes.json();
          finalImageUrl = udata.url;
        } else {
          alert("Image upload failed");
          setIsSaving(false);
          setUploadingImage(false);
          return;
        }
        setUploadingImage(false);
      }

      const formData = new FormData(e.currentTarget);
      const data = {
        title: formData.get("title") as string,
        slug: formData.get("slug") as string,
        excerpt: formData.get("excerpt") as string,
        content: formData.get("content") as string, // plain text or raw HTML for MVP
        coverImageUrl: finalImageUrl,
        authorName: formData.get("authorName") as string,
        isPublished: formData.get("isPublished") === "on",
        publishedAt: formData.get("isPublished") === "on" && (!post?.publishedAt) ? new Date().toISOString() : post?.publishedAt,
      };

      const url = isEdit ? `/api/blog/${post.id}` : "/api/blog";
      const method = isEdit ? "PATCH" : "POST";
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) throw new Error("Failed to save post");
      alert(`Post ${isEdit ? "updated" : "created"}!`);
      setIsOpen(false);
      router.refresh();
    } catch {
      alert("Failed to save post");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      {isEdit ? (
        <button 
          onClick={() => setIsOpen(true)}
          className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 flex items-center justify-center transition-colors shadow-sm"
        >
          ✏️
        </button>
      ) : (
        <button 
          onClick={() => setIsOpen(true)}
          className="btn-primary text-sm px-4 py-2 flex items-center gap-2 shadow-brand/20"
        >
          <span>➕</span> Add Post
        </button>
      )}

      {isOpen && (
        <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title={isEdit ? "Edit Blog Post" : "New Blog Post"}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-brand mb-1">Title</label>
                <input name="title" defaultValue={post?.title} required className="input w-full" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-brand mb-1">Slug (URL)</label>
                <input name="slug" defaultValue={post?.slug} required className="input w-full" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-brand mb-1">Author Name</label>
                <input name="authorName" defaultValue={post?.authorName || "ShopOS Editorial"} required className="input w-full" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-brand mb-1">Cover Image</label>
                <div className="relative w-full h-12 rounded-xl border-2 border-dashed border-border flex items-center justify-center overflow-hidden hover:border-accent bg-surface cursor-pointer group">
                   <input 
                      type="file" 
                      accept="image/*"
                      className="absolute inset-0 opacity-0 cursor-pointer z-10"
                      onChange={(e) => {
                         const f = e.target.files?.[0];
                         if (f) {
                            setCoverImageFile(f);
                            setCoverImagePreview(URL.createObjectURL(f));
                         }
                      }}
                   />
                   {coverImagePreview ? (
                      <div className="absolute inset-0 flex items-center justify-between px-3">
                         <img src={coverImagePreview} alt="Preview" className="h-8 w-8 object-cover rounded-md" />
                         <span className="text-xs font-bold text-brand bg-white/80 px-2 py-1 rounded">Change</span>
                      </div>
                   ) : (
                      <span className="text-xs font-bold text-muted group-hover:text-accent">Upload Image</span>
                   )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-brand mb-1">Excerpt (Short description)</label>
              <textarea name="excerpt" defaultValue={post?.excerpt || ""} className="input w-full h-20" />
            </div>

            <div>
              <label className="block text-sm font-semibold text-brand mb-1">Content (Basic HTML allowed)</label>
              <textarea name="content" defaultValue={post?.content || ""} required className="input w-full h-40 font-mono text-sm" />
            </div>

            <div className="flex items-center gap-2 bg-slate-50 p-4 rounded-xl border border-border">
              <input 
                type="checkbox" 
                id="isPublished" 
                name="isPublished" 
                defaultChecked={post?.isPublished}
                className="w-5 h-5 accent-brand rounded"
              />
              <label htmlFor="isPublished" className="font-bold cursor-pointer text-brand select-none">
                Publish this post publicly
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-border mt-6">
              <button type="button" onClick={() => setIsOpen(false)} className="btn-secondary h-11 px-6">
                Cancel
              </button>
              <button type="submit" disabled={isSaving || uploadingImage} className="btn-primary h-11 px-8 shadow-md">
                {uploadingImage ? "Uploading Image..." : isSaving ? "Saving..." : (isEdit ? "Update Post" : "Create Post")}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
