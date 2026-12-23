"use client";

import { useState } from "react";
import { ProductFormClient } from "./ProductFormClient";
import type { Category, products } from "@/lib/db/schema";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";

type Product = typeof products.$inferSelect;

export function ProductActionsClient({
  product,
  categories,
}: {
  product: Product;
  categories: Category[];
}) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleDelete() {
    if (!window.confirm(`Are you sure you want to delete "${product.name}"?`)) {
      return;
    }

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        router.refresh(); // Refresh server component
      } else {
        const data = await res.json();
        alert(data.error || "Failed to delete product");
      }
    } catch (err) {
      alert("An error occurred while deleting");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="flex gap-2">
      <ProductFormClient categories={categories} initialData={product} />
      <button
        onClick={handleDelete}
        disabled={isDeleting}
        aria-label="Delete product"
        className="w-8 h-8 rounded-lg border border-red-100 bg-red-50 text-red-500 hover:bg-red-100 flex items-center justify-center transition-colors disabled:opacity-50"
      >
        {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}
