import React, { useState, useMemo } from "react";
import {
  Smartphone,
  Tablet,
  Laptop,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Check,
  Search,
  Eye,
  EyeOff,
  CheckCircle2,
  Layers,
  Sparkles,
} from "lucide-react";
import { Product, resolveImageUrl } from "../types";
import {
  useShopFeaturedCollections,
  FeaturedCollectionId,
  FEATURED_COLLECTION_ORDER,
  resolveCollectionProducts,
  matchesGadgetShopCategory,
} from "../context/ShopFeaturedCollectionsContext";

interface AdminShopFeaturedCollectionsManagerProps {
  products: Product[];
}

export default function AdminShopFeaturedCollectionsManager({
  products,
}: AdminShopFeaturedCollectionsManagerProps) {
  const { config, updateCollection } = useShopFeaturedCollections();
  const [activeCollectionId, setActiveCollectionId] =
    useState<FeaturedCollectionId>("popular_iphones");
  const [inventorySearch, setInventorySearch] = useState("");
  const [filterByCategoryOnly, setFilterByCategoryOnly] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const gadgetProducts = useMemo(() => {
    return products.filter((p) => (p.productType || "phone") !== "vehicle");
  }, [products]);

  const activeCollection = config.collections[activeCollectionId];

  // Resolve current ordered products for the active collection
  const selectedProducts = useMemo(() => {
    return resolveCollectionProducts(activeCollection, gadgetProducts);
  }, [activeCollection, gadgetProducts]);

  const selectedProductIds = useMemo(() => {
    return selectedProducts.map((p) => p.id);
  }, [selectedProducts]);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleTogglePublish = async (colId: FeaturedCollectionId) => {
    const col = config.collections[colId];
    const currentResolvedIds = resolveCollectionProducts(col, gadgetProducts).map((p) => p.id);
    const nextPublished = !col.published;
    await updateCollection(colId, {
      published: nextPublished,
      productIds: currentResolvedIds,
    });
    showToast(
      `${col.title} is now ${nextPublished ? "Published" : "Unpublished"} on the Shop page.`
    );
  };

  const handleAddProduct = async (productId: string) => {
    if (selectedProductIds.includes(productId)) return;
    const nextIds = [...selectedProductIds, productId];
    await updateCollection(activeCollectionId, {
      productIds: nextIds,
    });
    showToast(`Added product to ${activeCollection.title}.`);
  };

  const handleRemoveProduct = async (productId: string) => {
    const nextIds = selectedProductIds.filter((id) => id !== productId);
    await updateCollection(activeCollectionId, {
      productIds: nextIds,
    });
    showToast(`Removed product from ${activeCollection.title}.`);
  };

  const handleMoveProduct = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= selectedProductIds.length) return;
    const nextIds = [...selectedProductIds];
    const [moved] = nextIds.splice(index, 1);
    nextIds.splice(targetIndex, 0, moved);
    await updateCollection(activeCollectionId, {
      productIds: nextIds,
    });
    showToast(`Updated display order for ${activeCollection.title}.`);
  };

  const availableInventoryForPicker = useMemo(() => {
    let list = gadgetProducts;
    if (filterByCategoryOnly) {
      list = list.filter((p) => matchesGadgetShopCategory(p, activeCollection.categoryKey));
    }
    if (inventorySearch.trim()) {
      const q = inventorySearch.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          (p.condition || "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [gadgetProducts, filterByCategoryOnly, activeCollection.categoryKey, inventorySearch]);

  const getCollectionIcon = (id: FeaturedCollectionId) => {
    if (id === "popular_iphones" || id === "popular_android") return Smartphone;
    if (id === "featured_tablets") return Tablet;
    return Laptop;
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#111827] border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#00B14F] text-xs font-extrabold uppercase tracking-wider mb-1">
            <Layers className="w-4 h-4" />
            <span>Shop Landing Page Configuration</span>
          </div>
          <h3 className="text-base sm:text-lg font-black text-white">
            Featured Gadget Collections Manager
          </h3>
          <p className="text-xs text-gray-400 mt-1 max-w-2xl">
            Select existing inventory products for each Shop collection, arrange their exact display
            order, and publish or unpublish sections. Only published collections with at least one
            selected product appear on the customer-facing Shop page.
          </p>
        </div>

        {statusMessage && (
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#00B14F]/15 border border-[#00B14F]/40 text-[#00B14F] text-xs font-bold shrink-0">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}
      </div>

      {/* 4 Collection Cards Overview / Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {FEATURED_COLLECTION_ORDER.map((colId) => {
          const col = config.collections[colId];
          const Icon = getCollectionIcon(colId);
          const resolved = resolveCollectionProducts(col, gadgetProducts);
          const isSelectedTab = activeCollectionId === colId;
          const isVisibleOnShop = col.published && resolved.length > 0;

          return (
            <div
              key={colId}
              onClick={() => {
                setActiveCollectionId(colId);
                setFilterByCategoryOnly(true);
              }}
              className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                isSelectedTab
                  ? "bg-[#161F30] border-[#00B14F] shadow-lg shadow-[#00B14F]/10"
                  : "bg-[#111827] border-gray-800 hover:border-gray-700"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      isSelectedTab
                        ? "bg-[#00B14F] text-black"
                        : "bg-gray-800 text-gray-300"
                    }`}
                  >
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-white leading-snug">
                      {col.title}
                    </h4>
                    <span className="text-[11px] text-gray-400">
                      {resolved.length} {resolved.length === 1 ? "product" : "products"} selected
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-gray-800/80 flex items-center justify-between gap-2">
                <span
                  className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                    isVisibleOnShop
                      ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                      : "bg-gray-800 text-gray-400 border border-gray-700"
                  }`}
                >
                  {isVisibleOnShop
                    ? "Live on Shop"
                    : !col.published
                    ? "Unpublished"
                    : "Empty (Hidden)"}
                </span>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleTogglePublish(colId);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition cursor-pointer ${
                    col.published
                      ? "bg-gray-800 hover:bg-red-950/60 text-gray-300 hover:text-red-300 border border-gray-700"
                      : "bg-[#00B14F] hover:bg-[#00c95a] text-black"
                  }`}
                >
                  {col.published ? (
                    <>
                      <EyeOff className="w-3 h-3" />
                      <span>Unpublish</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3 h-3" />
                      <span>Publish</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Collection Editor Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Ordered Products in Active Collection */}
        <div className="lg:col-span-6 p-5 rounded-2xl bg-[#111827] border border-gray-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-800">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#00B14F]">
                Active Collection ({activeCollection.categoryKey})
              </span>
              <h4 className="text-base font-black text-white">{activeCollection.title}</h4>
            </div>

            <button
              type="button"
              onClick={() => handleTogglePublish(activeCollectionId)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                activeCollection.published
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25"
                  : "bg-gray-800 text-gray-400 border border-gray-700 hover:text-white"
              }`}
            >
              {activeCollection.published ? (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Published on Shop</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Unpublished (Click to Publish)</span>
                </>
              )}
            </button>
          </div>

          {selectedProducts.length === 0 ? (
            <div className="py-12 px-4 text-center rounded-xl bg-gray-900/60 border border-dashed border-gray-800 space-y-2">
              <p className="text-xs font-bold text-gray-300">
                No products selected for {activeCollection.title}
              </p>
              <p className="text-[11px] text-gray-500 max-w-sm mx-auto">
                This collection is automatically hidden on the customer Shop page until you select at
                least one product from the inventory list on the right.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-[11px] text-gray-400">
                Use the arrows to arrange the display order on the Shop page:
              </p>
              {selectedProducts.map((product, idx) => (
                <div
                  key={product.id}
                  className="p-3 rounded-xl bg-gray-900/90 border border-gray-800 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-gray-800 text-gray-300 text-xs font-black flex items-center justify-center shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <img
                      src={resolveImageUrl(product.image)}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-lg object-contain bg-gray-800 border border-gray-700 p-1 shrink-0"
                    />
                    <div className="min-w-0">
                      <h5 className="text-xs font-extrabold text-white truncate">
                        {product.name}
                      </h5>
                      <p className="text-[11px] text-gray-400 truncate">
                        {product.brand} · {product.condition} ·{" "}
                        <span className="text-[#00B14F] font-bold">
                          ₦{product.price?.toLocaleString()}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMoveProduct(idx, "up")}
                      disabled={idx === 0}
                      title="Move up"
                      className={`p-1.5 rounded-lg border transition ${
                        idx === 0
                          ? "border-gray-800 text-gray-700 cursor-not-allowed"
                          : "border-gray-700 bg-gray-800 text-gray-300 hover:text-white hover:border-gray-600 cursor-pointer"
                      }`}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveProduct(idx, "down")}
                      disabled={idx === selectedProducts.length - 1}
                      title="Move down"
                      className={`p-1.5 rounded-lg border transition ${
                        idx === selectedProducts.length - 1
                          ? "border-gray-800 text-gray-700 cursor-not-allowed"
                          : "border-gray-700 bg-gray-800 text-gray-300 hover:text-white hover:border-gray-600 cursor-pointer"
                      }`}
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveProduct(product.id)}
                      title="Remove from collection"
                      className="p-1.5 rounded-lg border border-red-900/40 bg-red-950/30 text-red-400 hover:bg-red-900/50 hover:text-red-200 transition cursor-pointer ml-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Select from Existing Inventory */}
        <div className="lg:col-span-6 p-5 rounded-2xl bg-[#111827] border border-gray-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-800">
            <div>
              <h4 className="text-sm font-black text-white">
                Add Existing Inventory to "{activeCollection.title}"
              </h4>
              <p className="text-[11px] text-gray-400">
                Select from your live catalog ({gadgetProducts.length} total gadgets)
              </p>
            </div>

            <div className="flex items-center gap-1 bg-gray-900 p-1 rounded-xl border border-gray-800 self-start">
              <button
                type="button"
                onClick={() => setFilterByCategoryOnly(true)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  filterByCategoryOnly
                    ? "bg-[#00B14F] text-black"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                {activeCollection.categoryKey} Only
              </button>
              <button
                type="button"
                onClick={() => setFilterByCategoryOnly(false)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  !filterByCategoryOnly
                    ? "bg-[#00B14F] text-black"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                All Gadgets
              </button>
            </div>
          </div>

          {/* Search Inventory */}
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={inventorySearch}
              onChange={(e) => setInventorySearch(e.target.value)}
              placeholder={`Search inventory to add to ${activeCollection.title}...`}
              className="w-full bg-[#0B0F17] border border-gray-800 focus:border-[#00B14F] rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none"
            />
          </div>

          {/* Inventory List */}
          <div className="max-h-[420px] overflow-y-auto space-y-2 pr-1">
            {availableInventoryForPicker.length === 0 ? (
              <div className="py-10 px-4 text-center rounded-xl bg-gray-900/50 border border-gray-800 space-y-2">
                <p className="text-xs font-bold text-gray-300">
                  No matching inventory products found
                </p>
                {filterByCategoryOnly && (
                  <button
                    type="button"
                    onClick={() => setFilterByCategoryOnly(false)}
                    className="text-xs font-bold text-[#00B14F] hover:underline cursor-pointer"
                  >
                    Show all gadget inventory instead
                  </button>
                )}
              </div>
            ) : (
              availableInventoryForPicker.map((product) => {
                const isSelected = selectedProductIds.includes(product.id);
                return (
                  <div
                    key={product.id}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 transition ${
                      isSelected
                        ? "bg-[#00B14F]/10 border-[#00B14F]/40"
                        : "bg-gray-900/70 border-gray-800 hover:border-gray-700"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={resolveImageUrl(product.image)}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-lg object-contain bg-gray-800 border border-gray-700 p-1 shrink-0"
                      />
                      <div className="min-w-0">
                        <h5 className="text-xs font-bold text-white truncate">{product.name}</h5>
                        <p className="text-[11px] text-gray-400 truncate">
                          {product.brand} · {product.condition} ·{" "}
                          <span className="text-[#00B14F] font-bold">
                            ₦{product.price?.toLocaleString()}
                          </span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        isSelected
                          ? handleRemoveProduct(product.id)
                          : handleAddProduct(product.id)
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 shrink-0 transition cursor-pointer ${
                        isSelected
                          ? "bg-[#00B14F] text-black"
                          : "bg-gray-800 hover:bg-gray-700 text-white border border-gray-700"
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Selected</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Select</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
