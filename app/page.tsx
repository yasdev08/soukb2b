// app/page.tsx â€” Homepage: supplier directory
import { createServerClient } from "@/lib/supabase-server";
import { SupplierCard } from "@/components/supplier/SupplierCard";
import { CategoryFilter } from "@/components/supplier/CategoryFilter";
import { WilayaFilter } from "@/components/supplier/WilayaFilter";
import { SearchBar } from "@/components/ui/SearchBar";
import type { Supplier, Category } from "@/types";

interface SearchParams {
  category?: string;
  wilaya?: string;
  q?: string;
  page?: string;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const supabase = createServerClient();
  const page = parseInt(searchParams.page || "1");
  const perPage = 24;

  // --- Fetch categories ---
  const { data: categories } = await supabase
    .from("categories")
    .select("*")
    .is("parent_id", null)
    .order("sort_order");

  // Build supplier id constraints from category + keyword search.
  // This lets keyword search match both supplier names and product names.
  let constrainedSupplierIds: string[] | null = null;

  if (searchParams.category) {
    const { data: byCategory } = await supabase
      .from("products")
      .select("supplier_id")
      .eq("category_id", searchParams.category)
      .eq("is_active", true);

    constrainedSupplierIds = Array.from(
      new Set((byCategory || []).map((p) => p.supplier_id as string))
    );
  }

  if (searchParams.q?.trim()) {
    const keyword = searchParams.q.trim();
    const [{ data: supplierMatches }, { data: productMatches }] = await Promise.all([
      supabase
        .from("suppliers_with_profile")
        .select("id")
        .or(`business_name.ilike.%${keyword}%,description.ilike.%${keyword}%`)
        .eq("is_active", true),
      supabase
        .from("products")
        .select("supplier_id")
        .ilike("name", `%${keyword}%`)
        .eq("is_active", true),
    ]);

    const searchIds = new Set<string>([
      ...(supplierMatches || []).map((s) => s.id as string),
      ...(productMatches || []).map((p) => p.supplier_id as string),
    ]);

    if (constrainedSupplierIds === null) {
      constrainedSupplierIds = Array.from(searchIds);
    } else {
      constrainedSupplierIds = constrainedSupplierIds.filter((id) =>
        searchIds.has(id)
      );
    }
  }

  async function fetchSuppliers(from: "suppliers_with_profile" | "suppliers") {
    let query = supabase
      .from(from)
      .select("*", { count: "exact" })
      .eq("is_active", true)
      .order("verified_badge", { ascending: false })
      .order("avg_rating", { ascending: false })
      .range((page - 1) * perPage, page * perPage - 1);

    if (searchParams.wilaya) {
      query = query.eq("wilaya", searchParams.wilaya);
    }

    if (constrainedSupplierIds !== null) {
      if (constrainedSupplierIds.length === 0) {
        query = query.in("id", ["00000000-0000-0000-0000-000000000000"]);
      } else {
        query = query.in("id", constrainedSupplierIds);
      }
    }

    return query;
  }

  let { data: suppliers, count, error } = await fetchSuppliers("suppliers_with_profile");
  if (error) {
    const fallback = await fetchSuppliers("suppliers");
    suppliers = fallback.data as typeof suppliers;
    count = fallback.count;
  }
  const totalPages = Math.ceil((count || 0) / perPage);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Hero */}
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-3">
          Trouvez des fournisseurs grossistes vÃ©rifiÃ©s en AlgÃ©rie
        </h1>
        <p className="text-gray-600 text-lg max-w-xl mx-auto">
          La plateforme B2B pour connecter les e-commerÃ§ants avec les meilleurs grossistes.
        </p>
        <div className="mt-6 max-w-lg mx-auto">
          <SearchBar placeholder="Rechercher un fournisseur ou produit..." />
        </div>
      </div>

      {/* Stats bar */}
      <div className="flex justify-center gap-8 text-sm text-gray-500 mb-8">
        <span>âœ… {count || 0} fournisseurs actifs</span>
        <span>ðŸ“¦ Produits vÃ©rifiÃ©s</span>
        <span>ðŸ“ 48 wilayas couvertes</span>
      </div>

      <div className="flex gap-6">
        {/* Sidebar filters */}
        <aside className="hidden lg:block w-56 shrink-0">
          <div className="sticky top-6 space-y-6">
            <CategoryFilter
              categories={categories as Category[]}
              selected={searchParams.category}
            />
            <WilayaFilter selected={searchParams.wilaya} />
          </div>
        </aside>

        {/* Supplier grid */}
        <div className="flex-1">
          {!suppliers || suppliers.length === 0 ? (
            <div className="text-center py-20 text-gray-400">
              Aucun fournisseur trouvÃ© pour ces critÃ¨res.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {suppliers?.map((supplier) => (
                  <SupplierCard key={supplier.id} supplier={supplier as Supplier} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center gap-2 mt-10">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <a
                      key={p}
                      href={`?page=${p}${searchParams.category ? `&category=${searchParams.category}` : ""}${searchParams.wilaya ? `&wilaya=${searchParams.wilaya}` : ""}`}
                      className={`px-4 py-2 rounded border text-sm ${
                        p === page
                          ? "bg-blue-600 text-white border-blue-600"
                          : "border-gray-300 text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      {p}
                    </a>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

