import Image from "next/image";
import { AlertTriangle, CheckCircle2, Package, XCircle } from "lucide-react";
import { getAdminProducts, getActiveCategories } from "@/lib/db/queries";
import { getCoverImage } from "@/lib/utils";
import { ProductFormClient } from "@/components/admin/ProductFormClient";
import { ProductExcelImportModal } from "@/components/admin/ProductExcelImportModal";
import { ProductActionsClient } from "@/components/admin/ProductActionsClient";
import { AdminProductQuickEdit } from "@/components/admin/AdminProductQuickEdit";
import { ProductStatusToggle } from "@/components/admin/ProductStatusToggle";
import { AdminProductsFilterBar } from "@/components/admin/AdminProductsFilterBar";
import { CatalogSectionTabs } from "@/components/admin/ui/CatalogSectionTabs";
import { MetricCard } from "@/components/admin/charts/MetricCard";
import { CopyShareButton } from "@/components/admin/ui/CopyShareButton";

export const revalidate = 0;

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; filter?: string }>;
}) {
  const params = await searchParams;
  const query = (params?.q ?? "").trim().toLowerCase();
  const categoryFilter = params?.category ?? "";
  const stockFilter = params?.filter ?? "all";

  const [products, categories] = await Promise.all([
    getAdminProducts(100),
    getActiveCategories(),
  ]);

  const activeCount = products.filter((p) => p.isActive).length;
  const lowStockCount = products.filter(
    (p) => p.trackStock !== false && p.stock <= p.lowStockThreshold && p.stock > 0
  ).length;
  const outOfStockCount = products.filter(
    (p) => p.trackStock !== false && p.stock <= 0
  ).length;

  const filteredProducts = products.filter((p) => {
    if (query) {
      const matchName = p.name.toLowerCase().includes(query);
      const matchSku = (p.sku ?? "").toLowerCase().includes(query);
      if (!matchName && !matchSku) return false;
    }
    if (categoryFilter && p.categoryId !== categoryFilter) {
      return false;
    }
    if (stockFilter === "active" && !p.isActive) return false;
    if (stockFilter === "draft" && p.isActive) return false;
    if (
      stockFilter === "low_stock" &&
      !(p.trackStock !== false && p.stock <= p.lowStockThreshold && p.stock > 0)
    ) {
      return false;
    }
    if (
      stockFilter === "out_of_stock" &&
      !(p.trackStock !== false && p.stock <= 0)
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="p-3 md:p-6 lg:p-8 max-w-7xl mx-auto">
      <CatalogSectionTabs />
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 md:mb-8">
        <div>
          <h1 className="font-display font-bold text-xl md:text-2xl text-brand">
            Product Management
          </h1>
          <p className="text-muted text-xs md:text-sm mt-1">
            Add, edit, and organize your catalog
          </p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto flex-wrap">
          <ProductExcelImportModal />
          <ProductFormClient categories={categories} />
        </div>
      </div>

      {/* Shared clickable stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4 mb-6 md:mb-8">
        <MetricCard
          label="Total Products"
          value={products.length}
          icon={Package}
          href="/admin/products"
          active={stockFilter === "all" && !categoryFilter && !query}
        />
        <MetricCard
          label="Active"
          value={activeCount}
          icon={CheckCircle2}
          tone="success"
          href="/admin/products?filter=active"
          active={stockFilter === "active"}
        />
        <MetricCard
          label="Low Stock"
          value={lowStockCount}
          icon={AlertTriangle}
          tone="warning"
          href="/admin/products?filter=low_stock"
          active={stockFilter === "low_stock"}
        />
        <MetricCard
          label="Out of Stock"
          value={outOfStockCount}
          icon={XCircle}
          tone="danger"
          href="/admin/products?filter=out_of_stock"
          active={stockFilter === "out_of_stock"}
        />
      </div>

      {/* Products table */}
      <div className="card p-0 overflow-hidden border border-border shadow-sm">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between px-4 sm:px-5 py-3 sm:py-4 border-b border-border gap-3">
          <h2 className="font-bold text-base text-brand">
            Products ({filteredProducts.length}
            {filteredProducts.length !== products.length ? ` of ${products.length}` : ""})
          </h2>
          <AdminProductsFilterBar
            categories={categories}
            initialSearch={params?.q ?? ""}
            initialCategory={categoryFilter}
            initialFilter={stockFilter}
          />
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price &amp; Stock</th>
                <th>Sales</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-muted">
                    {products.length === 0
                      ? "No products yet. Click \"+ Add Product\" to get started."
                      : "No products match the current filters."}
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const cover = getCoverImage(
                    p.images as Array<{ url: string; isCover: boolean }>
                  );
                  const categoryName =
                    categories.find((c) => c.id === p.categoryId)?.name ?? "—";

                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-surface border border-border overflow-hidden shrink-0 relative">
                            {cover !== "/images/placeholder.webp" && (
                              <Image
                                src={cover}
                                alt={p.name}
                                fill
                                className="object-cover"
                                sizes="40px"
                              />
                            )}
                          </div>
                          <div>
                            <div className="font-semibold text-sm">{p.name}</div>
                            <div className="text-xs text-muted">{p.sku ?? "—"}</div>
                          </div>
                        </div>
                      </td>
                      <td className="text-sm text-muted">{categoryName}</td>
                      <td>
                        <AdminProductQuickEdit
                          productId={p.id}
                          productName={p.name}
                          initialPricePaisa={p.priceInPaisa}
                          initialStock={p.stock}
                          trackStock={p.trackStock !== false}
                        />
                      </td>
                      <td className="font-bold text-sm">{p.totalSales}</td>
                      <td>
                        <ProductStatusToggle productId={p.id} initialActive={p.isActive} />
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          <CopyShareButton
                            path={`/products/${p.slug}`}
                            label="Copy product link"
                          />
                          <ProductActionsClient product={p} categories={categories} />
                        </div>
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
