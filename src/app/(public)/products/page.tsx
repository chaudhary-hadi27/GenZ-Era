import type { Metadata } from "next";
import { getProducts, getActiveCategories } from "@/lib/db/queries";
import { ProductCard } from "@/components/public/ProductCard";
import { ProductFilters } from "@/components/public/ProductFilters";

export const metadata: Metadata = { title: "All Products" };

interface SearchParams {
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
  const page = Number(sp.page ?? 1);
  const limit = 24;
  const offset = (page - 1) * limit;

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
      <div className="mb-6">
        <h1 className="font-display font-bold text-2xl text-brand">
          {sp.search ? `Search: "${sp.search}"` : sp.categoryId ? "Category Products" : "All Products"}
        </h1>
        <p className="text-muted text-sm mt-1">{products.length} products found</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Filters sidebar */}
        <aside className="lg:w-56 shrink-0">
          <ProductFilters categories={categories} currentSearch={sp} />
        </aside>

        {/* Products grid */}
        <div className="flex-1">
          {products.length === 0 ? (
            <div className="text-center py-20">
              <div className="text-5xl mb-4">🔍</div>
              <p className="font-semibold text-text mb-1">No products found</p>
              <p className="text-sm text-muted">Try adjusting your filters or search terms</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
              {products.map((p, i) => (
                <ProductCard key={p.id} product={p} priority={i < 4} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
