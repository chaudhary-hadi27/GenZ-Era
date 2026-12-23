"use client";

import { BlogPost } from "@/lib/db/schema";
import { useState } from "react";


import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { BlogFormClient } from "./BlogFormClient";

interface Props {
  post: BlogPost;
}

export function BlogActionsClient({ post }: Props) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this blog post?")) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/blog/${post.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete post");
      alert("Blog post deleted successfully!");
      router.refresh();
    } catch (e) {
      alert("An error occurred while deleting.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex gap-2">
      <BlogFormClient post={post} />
      <button 
        onClick={handleDelete} 
        disabled={isDeleting}
        aria-label="Delete post"
        className="w-8 h-8 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 flex items-center justify-center transition-colors shadow-sm"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
