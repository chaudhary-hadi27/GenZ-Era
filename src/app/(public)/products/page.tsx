import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { getProducts, getActiveCategories } from "@/lib/db/queries";
import { ProductCard } from "@/components/public/ProductCard";
import { ProductFilters } from "@/components/public/ProductFilters";

export const metadata: Metadata = { title: "All Products" };

interface SearchParams {
  [key: string]: string | string[] | undefined;
  categoryId?: string;
  search?: string;
  minPrice?: string;
  maxPrice?: string;
  sortBy?: string;
  page?: string;
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const limit = 24;
  const offset = (page - 1) * limit;

  function buildPageHref(nextPage: number) {
    const params = new URLSearchParams();
    Object.entries(sp).forEach(([k, v]) => {
      if (typeof v === "string" && v && k !== "page") params.set(k, v);
    });
    if (nextPage > 1) params.set("page", String(nextPage));
    const qs = params.toString();
    return qs ? `/products?${qs}` : "/products";
  }

  const [products, categories] = await Promise.all([
    getProducts({
      categoryId: sp.categoryId,
      search: sp.search,
      minPaisa: sp.minPrice ? Number(sp.minPrice) * 100 : undefined,
      maxPaisa: sp.maxPrice ? Number(sp.maxPrice) * 100 : undefined,
      sortBy: (sp.sortBy as "createdAt" | "price_asc" | "price_desc" | "sales" | "rating") ?? "createdAt",
      limit,
      offset,
    }),
    getActiveCategories(),
  ]);

  return (
    <div className="container-pad py-8">
      <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-brand">
            {sp.search ? `Search: "${sp.search}"` : sp.categoryId ? "Category Products" : "All Products"}
          </h1>
          <p className="text-muted text-sm mt-1">{products.length} products found</p>
        </div>
      </div>

      <ProductFilters categories={categories} currentSearch={sp as Record<string, string | undefined>} />

      <div className="mt-4">
        {products.length === 0 ? (
          <div className="text-center py-20 bg-surface rounded-2xl border border-dashed border-border">
            <Search className="w-10 h-10 text-muted mx-auto mb-3 opacity-60" />
            <p className="font-semibold text-text mb-1">No products found</p>
            <p className="text-sm text-muted mb-4">Try adjusting your filters or search terms</p>
            <Link href="/products" className="btn-secondary text-xs px-4 py-2 inline-block">
              Reset Filters
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
              {products.map((p, i) => (
                <ProductCard key={p.id} product={p} priority={i < 4} />
              ))}
            </div>

            {(page > 1 || products.length === limit) && (
              <div className="flex items-center justify-center gap-3 mt-8">
                {page > 1 && (
                  <Link
                    href={buildPageHref(page - 1)}
                    className="btn-secondary text-xs px-4 py-2 inline-flex items-center gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" /> Previous
                  </Link>
                )}
                <span className="text-xs font-semibold text-muted">Page {page}</span>
                {products.length === limit && (
                  <Link
                    href={buildPageHref(page + 1)}
                    className="btn-secondary text-xs px-4 py-2 inline-flex items-center gap-1"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
