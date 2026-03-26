import { getProducts } from "@/lib/db/queries";
import { ProductCarousel } from "./ProductCarousel";

export async function SameCategoryProducts({ categoryId, productId }: { categoryId: string; productId: string }) {
  const products = await getProducts({ categoryId, limit: 12, sortBy: "sales" });
  const filtered = products.filter((p) => p.id !== productId);

  if (filtered.length === 0) return null;

  return (
    <div className="mt-12 border-t border-border pt-10">
      <ProductCarousel products={filtered} title="More from this Category" />
    </div>
  );
}

export async function OtherCategoryProducts({ categoryId }: { categoryId: string }) {
  const products = await getProducts({ limit: 16, sortBy: "sales" });
  const filtered = products.filter((p) => p.categoryId !== categoryId);

  if (filtered.length === 0) return null;

  return (
    <div className="mt-12 border-t border-border pt-10">
      <ProductCarousel products={filtered} title="Explore Other Categories" />
    </div>
  );
}
