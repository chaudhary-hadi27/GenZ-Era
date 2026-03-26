"use client";

import { useState } from "react";
import { ProductFormClient } from "./ProductFormClient";
import type { Category, products } from "@/lib/db/schema";
import { useRouter } from "next/navigation";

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
        className="text-xs px-2 py-1 rounded-lg border border-red-100 bg-red-50 text-red-500 hover:bg-red-100 transition-colors disabled:opacity-50"
      >
        {isDeleting ? "..." : "🗑️"}
      </button>
    </div>
  );
}
