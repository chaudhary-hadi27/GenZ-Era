import { getProducts, getActiveCategories } from "@/lib/db/queries";
import { formatPrice } from "@/lib/utils";
import { getCoverImage } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { ProductFormClient } from "@/components/admin/ProductFormClient";
import { ProductActionsClient } from "@/components/admin/ProductActionsClient";

export default async function AdminProductsPage() {
  const [products, categories] = await Promise.all([
    getProducts({ limit: 50 }),
    getActiveCategories(),
  ]);

  return (
    <div className="p-3 md:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 md:mb-8">
        <div>
          <h1 className="font-display font-bold text-xl md:text-2xl text-brand">Product Management</h1>
          <p className="text-muted text-xs md:text-sm mt-1">Add, edit, and organize your catalog</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button className="btn-secondary text-sm px-4 py-2">📥 Import CSV</button>
          <ProductFormClient categories={categories} />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4 mb-6 md:mb-8">
        {[
          { label: "Total Products", value: products.length, icon: "📦" },
          { label: "Active", value: products.filter((p) => p.isActive).length, icon: "✅" },
          { label: "Low Stock", value: products.filter((p) => p.stock <= p.lowStockThreshold && p.stock > 0).length, icon: "⚠️" },
          { label: "Out of Stock", value: products.filter((p) => p.stock <= 0).length, icon: "❌" },
        ].map((s) => (
          <div key={s.label} className="card-sm">
            <span className="text-xl">{s.icon}</span>
            <div className="font-display font-bold text-2xl text-brand mt-1">{s.value}</div>
            <div className="text-xs text-muted">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Products table */}
      <div className="card p-0 overflow-hidden border border-border shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between px-4 sm:px-5 py-3 sm:py-4 border-b border-border gap-3">
          <h2 className="font-bold text-base text-brand">All Products ({products.length})</h2>
          <input
            type="search"
            placeholder="🔍 Search products…"
            className="input w-full sm:w-56 py-2 text-sm"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Sales</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-muted">
                    No products yet. Click &ldquo;+ Add Product&rdquo; to get started.
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const cover = getCoverImage(
                    p.images as Array<{ url: string; isCover: boolean }>
                  );
                  const isLow = p.stock <= p.lowStockThreshold && p.stock > 0;
                  const isOut = p.stock <= 0;

                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-surface border border-border overflow-hidden shrink-0 relative">
                            {cover !== "/images/placeholder.webp" && (
                              <Image src={cover} alt={p.name} fill className="object-cover" sizes="40px" />
                            )}
                          </div>
                          <div>
                            <div className="font-semibold text-sm">{p.name}</div>
                            <div className="text-xs text-muted">{p.sku ?? "—"}</div>
                          </div>
                        </div>
                      </td>
                      <td className="text-sm text-muted">—</td>
                      <td>
                        <div className="font-bold text-sm">{formatPrice(p.priceInPaisa)}</div>
                        {p.compareAtPriceInPaisa && (
                          <div className="text-xs text-muted line-through">
                            {formatPrice(p.compareAtPriceInPaisa)}
                          </div>
                        )}
                      </td>
                      <td>
                        <span
                          className={`text-sm font-semibold ${
                            isOut
                              ? "text-danger"
                              : isLow
                              ? "text-amber-500"
                              : "text-text"
                          }`}
                        >
                          {isOut ? "Out of stock" : `${p.stock}${isLow ? " ⚠️" : ""}`}
                        </span>
                      </td>
                      <td className="font-bold text-sm">{p.totalSales}</td>
                      <td>
                        <span
                          className={p.isActive ? "pill-delivered" : "pill-pending"}
                        >
                          {p.isActive ? "Live" : "Draft"}
                        </span>
                      </td>
                      <td>
                        <ProductActionsClient product={p} categories={categories} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
