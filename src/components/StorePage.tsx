import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import {
  Search,
  X,
  SlidersHorizontal,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Smartphone,
  Tablet,
  Laptop,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Product } from "../types";
import ProductCard from "./ProductCard";
import { searchStoreProducts } from "../utils/searchUtils";
import {
  useShopFeaturedCollections,
  FEATURED_COLLECTION_ORDER,
  resolveCollectionProducts,
  matchesGadgetShopCategory,
  GadgetShopCategory,
} from "../context/ShopFeaturedCollectionsContext";

interface StorePageProps {
  products: Product[];
  compareList: Product[];
  onToggleCompare: (product: Product) => void;
  onOpenDetails: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  initialSearch?: string;
  initialBrand?: string;
  onShareProduct?: (product: Product) => void;
  onOpenSwapDeals?: () => void;
}

const BROWSE_CATEGORIES: {
  id: GadgetShopCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "iPhone", label: "iPhone", icon: Smartphone },
  { id: "Android", label: "Android", icon: Smartphone },
  { id: "Tablets", label: "Tablets", icon: Tablet },
  { id: "Laptops", label: "Laptops", icon: Laptop },
];

export default function StorePage({
  products,
  compareList,
  onToggleCompare,
  onOpenDetails,
  onQuickAdd,
  initialSearch = "",
  initialBrand = "All",
}: StorePageProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { config: featuredCollectionsConfig } = useShopFeaturedCollections();

  // Filter & Search States
  const [searchQuery, setSearchQuery] = useState<string>(() => {
    try {
      return sessionStorage.getItem("milito_store_search") || initialSearch;
    } catch {
      return initialSearch;
    }
  });

  const [selectedCategory, setSelectedCategory] = useState<string>(() => {
    try {
      return sessionStorage.getItem("milito_store_category") || initialBrand;
    } catch {
      return initialBrand;
    }
  });

  const [conditionFilter, setConditionFilter] = useState<string>(() => {
    try {
      return sessionStorage.getItem("milito_store_condition") || "All";
    } catch {
      return "All";
    }
  });

  const [priceRangeFilter, setPriceRangeFilter] = useState<string>(() => {
    try {
      return sessionStorage.getItem("milito_store_price_range") || "All";
    } catch {
      return "All";
    }
  });

  const [storageFilter, setStorageFilter] = useState<string>(() => {
    try {
      return sessionStorage.getItem("milito_store_storage") || "All";
    } catch {
      return "All";
    }
  });

  const [batteryHealthFilter, setBatteryHealthFilter] = useState<string>(() => {
    try {
      return sessionStorage.getItem("milito_store_battery") || "All";
    } catch {
      return "All";
    }
  });

  const [availabilityFilter, setAvailabilityFilter] = useState<string>(() => {
    try {
      return sessionStorage.getItem("milito_store_availability") || "All";
    } catch {
      return "All";
    }
  });

  const [priceSort, setPriceSort] = useState<"Default" | "LowToHigh" | "HighToLow" | "Newest">(
    () => {
      try {
        return (sessionStorage.getItem("milito_store_sort") as any) || "Default";
      } catch {
        return "Default";
      }
    }
  );

  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const itemsPerPage = 12;

  useEffect(() => {
    if (initialBrand) {
      setSelectedCategory(initialBrand);
      setCurrentPage(1);
    }
  }, [initialBrand]);

  useEffect(() => {
    if (initialSearch !== undefined) {
      setSearchQuery(initialSearch);
      setCurrentPage(1);
    }
  }, [initialSearch]);

  // Persist state to session storage
  useEffect(() => {
    try {
      sessionStorage.setItem("milito_store_search", searchQuery);
      sessionStorage.setItem("milito_store_category", selectedCategory);
      sessionStorage.setItem("milito_store_condition", conditionFilter);
      sessionStorage.setItem("milito_store_price_range", priceRangeFilter);
      sessionStorage.setItem("milito_store_storage", storageFilter);
      sessionStorage.setItem("milito_store_battery", batteryHealthFilter);
      sessionStorage.setItem("milito_store_availability", availabilityFilter);
      sessionStorage.setItem("milito_store_sort", priceSort);
    } catch {
      // ignore
    }
  }, [
    searchQuery,
    selectedCategory,
    conditionFilter,
    priceRangeFilter,
    storageFilter,
    batteryHealthFilter,
    availabilityFilter,
    priceSort,
  ]);

  // Non-vehicle gadget products
  const phoneProducts = useMemo(() => {
    return products.filter((p) => (p.productType || "phone") !== "vehicle");
  }, [products]);

  // Resolve published featured collections that have at least 1 selected existing inventory product
  const publishedFeaturedCollections = useMemo(() => {
    return FEATURED_COLLECTION_ORDER.map((colId) => {
      const colConfig = featuredCollectionsConfig.collections[colId];
      const resolvedProducts = resolveCollectionProducts(colConfig, phoneProducts);
      return {
        ...colConfig,
        products: resolvedProducts,
      };
    }).filter((col) => col.published && col.products.length > 0);
  }, [featuredCollectionsConfig, phoneProducts]);

  // Determine whether secondary filters or search or category selection are active
  const hasSecondaryFilters =
    conditionFilter !== "All" ||
    priceRangeFilter !== "All" ||
    storageFilter !== "All" ||
    batteryHealthFilter !== "All" ||
    availabilityFilter !== "All" ||
    priceSort !== "Default";

  const isLandingCollectionsMode =
    selectedCategory === "All" &&
    searchQuery.trim().length === 0 &&
    !hasSecondaryFilters &&
    publishedFeaturedCollections.length > 0;

  // Filter computation for Category / Search / Filter results view
  const filteredProducts = useMemo(() => {
    let list = phoneProducts;

    // 1. Search query
    if (searchQuery.trim().length > 0) {
      list = searchStoreProducts(list, searchQuery);
    }

    // 2. Category / Brand selection
    if (selectedCategory !== "All") {
      list = list.filter((p) => matchesGadgetShopCategory(p, selectedCategory));
    }

    // 3. Condition filter
    if (conditionFilter !== "All") {
      list = list.filter((p) => {
        const c = (p.condition || "").toLowerCase();
        if (conditionFilter === "Brand New") {
          return c.includes("brand new") || c === "new" || c === "sealed";
        }
        if (conditionFilter === "Premium UK Used") {
          return c.includes("used") || c.includes("grade") || c.includes("uk");
        }
        return p.condition === conditionFilter;
      });
    }

    // 4. Price range filter
    if (priceRangeFilter !== "All") {
      list = list.filter((p) => {
        if (priceRangeFilter === "under-200k") return p.price < 200000;
        if (priceRangeFilter === "200k-500k") return p.price >= 200000 && p.price <= 500000;
        if (priceRangeFilter === "500k-1m") return p.price >= 500000 && p.price <= 1000000;
        if (priceRangeFilter === "above-1m") return p.price > 1000000;
        return true;
      });
    }

    // 5. Storage filter
    if (storageFilter !== "All") {
      list = list.filter((p) => p.storageOptions && p.storageOptions.includes(storageFilter));
    }

    // 6. Battery health filter
    if (batteryHealthFilter !== "All") {
      list = list.filter((p) => {
        if (p.condition === "Brand New") return true;
        const val = p.batteryHealthValue || p.batteryHealth || "";
        if (batteryHealthFilter === "100%") return val === "100%";
        if (batteryHealthFilter === "95%+") return val === "95%+" || val === "100%";
        if (batteryHealthFilter === "90%+")
          return val === "90%+" || val === "95%+" || val === "100%";
        return true;
      });
    }

    // 7. Availability filter
    if (availabilityFilter !== "All") {
      list = list.filter((p) => {
        const isSoldOut =
          (typeof p.stockQuantity === "number" && p.stockQuantity <= 0) ||
          p.availability === "Sold Out" ||
          (p as any).status === "Sold Out";
        if (availabilityFilter === "Sold Out") return isSoldOut;
        if (availabilityFilter === "Available" || availabilityFilter === "In Stock")
          return !isSoldOut;
        if (availabilityFilter === "Few Left")
          return (
            typeof p.stockQuantity === "number" && p.stockQuantity > 0 && p.stockQuantity <= 3
          );
        return true;
      });
    }

    // Sorting
    if (priceSort === "LowToHigh") {
      return [...list].sort((a, b) => a.price - b.price);
    } else if (priceSort === "HighToLow") {
      return [...list].sort((a, b) => b.price - a.price);
    } else if (priceSort === "Newest") {
      return [...list].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    }

    return list;
  }, [
    phoneProducts,
    searchQuery,
    selectedCategory,
    conditionFilter,
    priceRangeFilter,
    storageFilter,
    batteryHealthFilter,
    availabilityFilter,
    priceSort,
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchQuery,
    selectedCategory,
    conditionFilter,
    priceRangeFilter,
    storageFilter,
    batteryHealthFilter,
    availabilityFilter,
    priceSort,
  ]);

  const paginatedProducts = useMemo(() => {
    return filteredProducts.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );
  }, [filteredProducts, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedCategory !== "All" ||
    hasSecondaryFilters;

  const handleResetAllFilters = useCallback(() => {
    setSearchQuery("");
    setSelectedCategory("All");
    setConditionFilter("All");
    setPriceRangeFilter("All");
    setStorageFilter("All");
    setBatteryHealthFilter("All");
    setAvailabilityFilter("All");
    setPriceSort("Default");
    setCurrentPage(1);
  }, []);

  const handleSelectCategory = useCallback((category: string) => {
    setSelectedCategory((prev) => (prev === category ? "All" : category));
    setCurrentPage(1);
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* =====================================================================
          1. HEADER, 2. SEARCH BAR WITH FILTER ICON & 3. BROWSE CATEGORIES
         ===================================================================== */}
      <div className="bg-white border-b border-gray-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-6 space-y-5">
          {/* 1. Header: "Discover Gadgets" + Subtitle */}
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#0F172A]">
              Discover Gadgets
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1 font-medium">
              Find the right device for your next upgrade.
            </p>
          </div>

          {/* 2. Search Bar with Filter Icon on the Right */}
          <div className="relative flex items-center">
            <Search className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              id="store-main-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search phones, tablets, laptops..."
              className="w-full bg-[#F8FAFC] hover:bg-gray-100/70 focus:bg-white border border-gray-200 focus:border-[#00B14F] focus:ring-2 focus:ring-[#00B14F]/15 pl-11 pr-20 py-3 sm:py-3.5 rounded-2xl text-xs sm:text-sm font-medium text-[#0F172A] placeholder-gray-400 focus:outline-none transition-all"
            />

            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {searchQuery && (
                <button
                  type="button"
                  id="store-clear-search-btn"
                  onClick={() => setSearchQuery("")}
                  className="p-1.5 text-gray-400 hover:text-gray-700 rounded-xl hover:bg-gray-200/70 transition cursor-pointer"
                  title="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                id="store-filter-icon-btn"
                onClick={() => setIsFiltersOpen(true)}
                aria-label="Filter gadgets"
                title="Filter gadgets"
                className={`p-2 rounded-xl transition cursor-pointer flex items-center justify-center relative ${
                  hasSecondaryFilters
                    ? "bg-[#00B14F] text-white shadow-xs"
                    : "text-gray-600 hover:text-[#0F172A] hover:bg-gray-200/70"
                }`}
              >
                <SlidersHorizontal className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
              </button>
            </div>
          </div>

          {/* 3. Browse Categories: Exactly Four Category Shortcuts (iPhone, Android, Tablets, Laptops) */}
          <div className="pt-1">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm sm:text-base font-extrabold text-[#0F172A] tracking-tight">
                Browse Categories
              </h2>
              {selectedCategory !== "All" && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory("All")}
                  className="text-xs font-extrabold text-[#00B14F] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>All Featured Collections</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-4 gap-2.5 sm:gap-4">
              {BROWSE_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isActive =
                  selectedCategory.toLowerCase() === cat.id.toLowerCase();

                return (
                  <button
                    key={cat.id}
                    type="button"
                    id={`store-cat-${cat.id.toLowerCase()}`}
                    onClick={() => handleSelectCategory(cat.id)}
                    className={`group py-3.5 sm:py-4 px-2 sm:px-4 rounded-2xl border transition-all duration-200 flex flex-col items-center justify-center gap-2 cursor-pointer active:scale-[0.98] ${
                      isActive
                        ? "bg-[#00B14F] text-white border-[#00B14F] shadow-md shadow-[#00B14F]/20"
                        : "bg-[#F8FAFC] hover:bg-white text-[#0F172A] border-gray-200/90 hover:border-[#00B14F] hover:shadow-xs"
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 sm:w-6 sm:h-6 transition-colors ${
                        isActive
                          ? "text-white"
                          : "text-gray-700 group-hover:text-[#00B14F]"
                      }`}
                    />
                    <span
                      className={`text-xs sm:text-sm font-extrabold tracking-tight ${
                        isActive
                          ? "text-white"
                          : "text-[#0F172A] group-hover:text-[#00B14F]"
                      }`}
                    >
                      {cat.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          4. MAIN CONTENT: FEATURED COLLECTIONS OR FILTERED CATEGORY CATALOG
         ===================================================================== */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-9">
        {isLandingCollectionsMode ? (
          /* FEATURED COLLECTIONS VIEW (Popular iPhones, Popular Android Phones, Featured Tablets, Featured Laptops) */
          <div className="space-y-8 sm:space-y-11">
            {publishedFeaturedCollections.map((collection) => (
              <section
                key={collection.id}
                aria-label={collection.title}
                className="space-y-4"
              >
                <div className="flex items-center justify-between border-b border-gray-200/80 pb-3">
                  <h2 className="text-base sm:text-xl font-black text-[#0F172A] tracking-tight">
                    {collection.title}
                  </h2>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory(collection.categoryKey);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="inline-flex items-center gap-1 text-xs sm:text-sm font-extrabold text-gray-600 hover:text-[#00B14F] transition-colors cursor-pointer"
                  >
                    <span>View all</span>
                    <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                </div>

                {/* Simple Product Card Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 items-start">
                  {collection.products.map((prod) => (
                    <ProductCard
                      key={`${collection.id}-${prod.id}`}
                      product={prod}
                      isComparing={compareList.some((p) => p.id === prod.id)}
                      onToggleCompare={onToggleCompare}
                      onOpenDetails={onOpenDetails}
                      onQuickAdd={onQuickAdd}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          /* CATEGORY / SEARCH / FILTERED PRODUCT GRID VIEW */
          <div>
            {/* Active View Header Bar */}
            <div className="bg-white border border-gray-200/90 p-3.5 sm:p-4 rounded-2xl flex flex-wrap justify-between items-center gap-3 mb-6 shadow-2xs">
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-gray-600 font-bold">
                {hasActiveFilters && publishedFeaturedCollections.length > 0 && (
                  <button
                    type="button"
                    onClick={handleResetAllFilters}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-[#0F172A] font-extrabold text-xs transition cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 text-[#00B14F]" />
                    <span>Featured Collections</span>
                  </button>
                )}

                <span className="text-[#0F172A] font-extrabold text-xs sm:text-sm">
                  {selectedCategory !== "All"
                    ? `${selectedCategory} Collection`
                    : searchQuery.trim()
                    ? `Search Results for "${searchQuery}"`
                    : "All Filtered Gadgets"}
                </span>

                <span className="text-gray-400">·</span>

                <span>
                  {filteredProducts.length}{" "}
                  {filteredProducts.length === 1 ? "device" : "devices"}
                </span>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <select
                  id="store-sort-select"
                  value={priceSort}
                  onChange={(e) => setPriceSort(e.target.value as any)}
                  className="bg-[#F8FAFC] border border-gray-200 rounded-xl px-3 py-1.5 text-xs text-[#0F172A] font-bold focus:outline-none focus:border-[#00B14F] cursor-pointer"
                >
                  <option value="Default">Sort: Relevant</option>
                  <option value="LowToHigh">Price: Low to High</option>
                  <option value="HighToLow">Price: High to Low</option>
                  <option value="Newest">Newest Arrivals</option>
                </select>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetAllFilters}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-bold transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                )}
              </div>
            </div>

            {/* Empty State */}
            {filteredProducts.length === 0 ? (
              <div className="bg-white rounded-3xl py-16 px-6 border border-gray-200 text-center shadow-2xs">
                <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-gray-200">
                  <Search className="w-6 h-6 text-gray-400" />
                </div>

                <h2 className="text-lg font-extrabold text-[#0F172A]">
                  No devices found
                </h2>

                <p className="text-xs sm:text-sm text-gray-500 mt-1.5 max-w-md mx-auto">
                  Try another category, model, or search term.
                </p>

                <div className="mt-5">
                  <button
                    type="button"
                    id="store-empty-clear-search-btn"
                    onClick={handleResetAllFilters}
                    className="px-5 py-2.5 rounded-xl bg-[#00B14F] hover:bg-[#009643] text-white text-xs font-extrabold transition cursor-pointer shadow-xs"
                  >
                    Back to Featured Collections
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 items-start">
                  {paginatedProducts.map((prod) => (
                    <ProductCard
                      key={prod.id}
                      product={prod}
                      isComparing={compareList.some((p) => p.id === prod.id)}
                      onToggleCompare={onToggleCompare}
                      onOpenDetails={onOpenDetails}
                      onQuickAdd={onQuickAdd}
                    />
                  ))}
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="mt-10 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className={`p-2.5 rounded-xl border transition-all ${
                        currentPage === 1
                          ? "bg-gray-100 text-gray-300 border-gray-200 cursor-not-allowed"
                          : "bg-white text-gray-700 border-gray-200 hover:bg-gray-100 cursor-pointer"
                      }`}
                      title="Previous Page"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    {Array.from({ length: totalPages }).map((_, i) => {
                      const pageNum = i + 1;
                      return (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setCurrentPage(pageNum)}
                          className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border font-bold text-xs transition-all cursor-pointer tabular-nums ${
                            currentPage === pageNum
                              ? "bg-[#0F172A] text-white border-[#0F172A]"
                              : "bg-white text-gray-700 border-gray-200 hover:bg-gray-100"
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() =>
                        setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                      }
                      disabled={currentPage === totalPages}
                      className={`p-2.5 rounded-xl border transition-all ${
                        currentPage === totalPages
                          ? "bg-gray-100 text-gray-300 border-gray-200 cursor-not-allowed"
                          : "bg-white text-gray-700 border-gray-200 hover:bg-gray-100 cursor-pointer"
                      }`}
                      title="Next Page"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* =====================================================================
          FILTER DRAWER MODAL (Opened from the Search Bar Filter Icon)
         ===================================================================== */}
      <AnimatePresence>
        {isFiltersOpen && (
          <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFiltersOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />

            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="relative w-full max-w-sm bg-white h-full shadow-2xl p-6 overflow-y-auto z-10 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-4 mb-5 border-b border-gray-200">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-[#0F172A]" />
                    <span className="text-sm font-extrabold uppercase tracking-wider text-[#0F172A]">
                      Filter & Sort Gadgets
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsFiltersOpen(false)}
                    className="p-1.5 rounded-full bg-gray-100 text-gray-600 hover:text-black cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-6 text-xs">
                  {/* Category */}
                  <div>
                    <h4 className="font-extrabold text-[#0F172A] uppercase tracking-wider mb-2.5">
                      Category
                    </h4>
                    <div className="grid grid-cols-2 gap-2">
                      {["All", "iPhone", "Android", "Tablets", "Laptops"].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          className={`py-2 px-3 rounded-xl border font-bold text-xs transition cursor-pointer ${
                            selectedCategory === cat
                              ? "bg-[#00B14F] text-white border-[#00B14F]"
                              : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                          }`}
                        >
                          {cat === "All" ? "All Categories" : cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Sort Order */}
                  <div>
                    <h4 className="font-extrabold text-[#0F172A] uppercase tracking-wider mb-2">
                      Sort By
                    </h4>
                    <select
                      value={priceSort}
                      onChange={(e) => setPriceSort(e.target.value as any)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-bold text-[#0F172A] focus:outline-none focus:border-[#00B14F]"
                    >
                      <option value="Default">Most Relevant</option>
                      <option value="LowToHigh">Price: Low to High</option>
                      <option value="HighToLow">Price: High to Low</option>
                      <option value="Newest">Newest Arrivals</option>
                    </select>
                  </div>

                  {/* Condition */}
                  <div>
                    <h4 className="font-extrabold text-[#0F172A] uppercase tracking-wider mb-2">
                      Condition
                    </h4>
                    <div className="space-y-2">
                      {["All", "Brand New", "Premium UK Used"].map((cond) => (
                        <label
                          key={cond}
                          className="flex items-center gap-2 font-semibold text-gray-700 cursor-pointer"
                        >
                          <input
                            type="radio"
                            name="drawer-cond"
                            checked={conditionFilter === cond}
                            onChange={() => setConditionFilter(cond)}
                            className="w-4 h-4 text-[#00B14F] accent-[#00B14F]"
                          />
                          <span>{cond}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Price Range */}
                  <div>
                    <h4 className="font-extrabold text-[#0F172A] uppercase tracking-wider mb-2">
                      Price Range
                    </h4>
                    <div className="space-y-2">
                      {[
                        { label: "All Prices", id: "All" },
                        { label: "Under ₦200,000", id: "under-200k" },
                        { label: "₦200,000–₦500,000", id: "200k-500k" },
                        { label: "₦500,000–₦1,000,000", id: "500k-1m" },
                        { label: "Above ₦1,000,000", id: "above-1m" },
                      ].map((pr) => (
                        <label
                          key={pr.id}
                          className="flex items-center gap-2 font-semibold text-gray-700 cursor-pointer"
                        >
                          <input
                            type="radio"
                            name="drawer-price"
                            checked={priceRangeFilter === pr.id}
                            onChange={() => setPriceRangeFilter(pr.id)}
                            className="w-4 h-4 text-[#00B14F] accent-[#00B14F]"
                          />
                          <span>{pr.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Storage Capacity */}
                  <div>
                    <h4 className="font-extrabold text-[#0F172A] uppercase tracking-wider mb-2">
                      Storage Capacity
                    </h4>
                    <div className="grid grid-cols-3 gap-2">
                      {["All", "64GB", "128GB", "256GB", "512GB", "1TB"].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStorageFilter(st)}
                          className={`py-2 rounded-lg border font-bold text-xs transition cursor-pointer ${
                            storageFilter === st
                              ? "bg-[#00B14F] text-white border-[#00B14F]"
                              : "bg-gray-50 text-gray-700 border-gray-200"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Availability */}
                  <div>
                    <h4 className="font-extrabold text-[#0F172A] uppercase tracking-wider mb-2">
                      Availability
                    </h4>
                    <div className="space-y-2">
                      {[
                        { label: "All Items", id: "All" },
                        { label: "Available (In Stock)", id: "Available" },
                        { label: "Few Left", id: "Few Left" },
                        { label: "Out of Stock", id: "Sold Out" },
                      ].map((av) => (
                        <label
                          key={av.id}
                          className="flex items-center gap-2 font-semibold text-gray-700 cursor-pointer"
                        >
                          <input
                            type="radio"
                            name="drawer-avail"
                            checked={availabilityFilter === av.id}
                            onChange={() => setAvailabilityFilter(av.id)}
                            className="w-4 h-4 text-[#00B14F] accent-[#00B14F]"
                          />
                          <span>{av.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer Action Buttons */}
              <div className="pt-6 border-t border-gray-200 flex items-center gap-3 mt-6">
                <button
                  type="button"
                  onClick={handleResetAllFilters}
                  className="w-1/2 py-3 rounded-xl border border-gray-300 font-bold text-xs text-gray-700 hover:bg-gray-100 transition cursor-pointer"
                >
                  Reset All
                </button>
                <button
                  type="button"
                  onClick={() => setIsFiltersOpen(false)}
                  className="w-1/2 py-3 rounded-xl bg-[#00B14F] text-white font-extrabold text-xs hover:bg-[#009643] transition shadow-sm cursor-pointer"
                >
                  Apply Filters
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
