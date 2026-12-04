import React, { useState, useMemo } from "react";
import {
  Wallet,
  Search,
  Check,
  Edit3,
  Save,
  X,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Calendar,
  FileText,
} from "lucide-react";
import { Product, resolveImageUrl } from "../types";
import {
  formatNaira,
  getProductInitialPayment,
  calculateProductEasyBuyPlan,
} from "../utils/easyBuyUtils";
import { matchesGadgetShopCategory, GadgetShopCategory } from "../context/ShopFeaturedCollectionsContext";
import { db, isFirebasePlaceholder } from "../lib/firebase";
import { doc, setDoc } from "firebase/firestore";

interface AdminEasyBuyManagerProps {
  products: Product[];
  onUpdateProduct: (updatedProduct: Product) => void;
}

export default function AdminEasyBuyManager({
  products,
  onUpdateProduct,
}: AdminEasyBuyManagerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"All" | GadgetShopCategory>("All");
  const [eligibilityFilter, setEligibilityFilter] = useState<"All" | "Enabled" | "Disabled">("All");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isSavingId, setIsSavingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Draft state for modal editing
  const [draftEnabled, setDraftEnabled] = useState<boolean>(true);
  const [draftInitialPayment, setDraftInitialPayment] = useState<number | "">("");
  const [draftDepositPercent, setDraftDepositPercent] = useState<number>(30);
  const [draftFrequency, setDraftFrequency] = useState<"weekly" | "monthly">("weekly");
  const [draftDurations, setDraftDurations] = useState<number[]>([4, 8, 12]);
  const [draftFee, setDraftFee] = useState<number>(0);
  const [draftDescription, setDraftDescription] = useState<string>("");
  const [draftTerms, setDraftTerms] = useState<string>("");

  const gadgetProducts = useMemo(() => {
    return products.filter((p) => (p.productType || "phone") !== "vehicle");
  }, [products]);

  const filteredProducts = useMemo(() => {
    return gadgetProducts.filter((p) => {
      if (categoryFilter !== "All" && !matchesGadgetShopCategory(p, categoryFilter)) {
        return false;
      }
      const isEnabled = p.easyBuyEnabled !== false;
      if (eligibilityFilter === "Enabled" && !isEnabled) return false;
      if (eligibilityFilter === "Disabled" && isEnabled) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = (p.name || "").toLowerCase().includes(q);
        const matchBrand = (p.brand || "").toLowerCase().includes(q);
        const matchCond = (p.condition || "").toLowerCase().includes(q);
        return matchName || matchBrand || matchCond;
      }
      return true;
    });
  }, [gadgetProducts, categoryFilter, eligibilityFilter, searchQuery]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const persistEasyBuyUpdate = async (updated: Product) => {
    setIsSavingId(updated.id);
    onUpdateProduct(updated);

    if (db && !isFirebasePlaceholder && updated.id) {
      const payload = {
        easyBuyEnabled: updated.easyBuyEnabled !== false,
        easyBuyInitialPayment:
          typeof updated.easyBuyInitialPayment === "number" && updated.easyBuyInitialPayment > 0
            ? updated.easyBuyInitialPayment
            : null,
        easyBuyDepositPercent: updated.easyBuyDepositPercent || 30,
        easyBuyFrequency: updated.easyBuyFrequency || "weekly",
        easyBuyDurations:
          Array.isArray(updated.easyBuyDurations) && updated.easyBuyDurations.length > 0
            ? updated.easyBuyDurations
            : [4, 8, 12],
        easyBuyFee: updated.easyBuyFee ?? 0,
        easyBuyDescription: updated.easyBuyDescription || null,
        easyBuyTerms: updated.easyBuyTerms || null,
        updatedAt: new Date().toISOString(),
      };
      try {
        await setDoc(doc(db, "products", updated.id), payload, { merge: true });
        await setDoc(doc(db, "product", updated.id), payload, { merge: true });
      } catch (err) {
        console.warn("[AdminEasyBuyManager] Firestore sync warning:", err);
      }
    }
    setIsSavingId(null);
  };

  const handleQuickToggle = async (product: Product) => {
    const nextEnabled = product.easyBuyEnabled === false;
    const updated: Product = {
      ...product,
      easyBuyEnabled: nextEnabled,
      updatedAt: new Date().toISOString(),
    };
    await persistEasyBuyUpdate(updated);
    showToast(
      `${product.name} ${nextEnabled ? "enabled for EasyBuy" : "removed from EasyBuy"}`
    );
  };

  const openConfigureModal = (product: Product) => {
    const freq = product.easyBuyFrequency === "monthly" ? "monthly" : "weekly";
    setEditingProduct(product);
    setDraftEnabled(product.easyBuyEnabled !== false);
    setDraftInitialPayment(
      typeof product.easyBuyInitialPayment === "number" && product.easyBuyInitialPayment > 0
        ? product.easyBuyInitialPayment
        : ""
    );
    setDraftDepositPercent(product.easyBuyDepositPercent || 30);
    setDraftFrequency(freq);
    setDraftDurations(
      Array.isArray(product.easyBuyDurations) && product.easyBuyDurations.length > 0
        ? product.easyBuyDurations
        : freq === "monthly"
        ? [1, 2, 3]
        : [4, 8, 12]
    );
    setDraftFee(product.easyBuyFee ?? 0);
    setDraftDescription(product.easyBuyDescription || "");
    setDraftTerms(product.easyBuyTerms || "");
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    const updated: Product = {
      ...editingProduct,
      easyBuyEnabled: draftEnabled,
      easyBuyInitialPayment:
        typeof draftInitialPayment === "number" && draftInitialPayment > 0
          ? draftInitialPayment
          : undefined,
      easyBuyDepositPercent: draftDepositPercent,
      easyBuyFrequency: draftFrequency,
      easyBuyDurations:
        draftDurations.length > 0
          ? [...draftDurations].sort((a, b) => a - b)
          : draftFrequency === "monthly"
          ? [1, 2, 3]
          : [4, 8, 12],
      easyBuyFee: Math.max(0, Number(draftFee) || 0),
      easyBuyDescription: draftDescription.trim() || undefined,
      easyBuyTerms: draftTerms.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };

    await persistEasyBuyUpdate(updated);
    setEditingProduct(null);
    showToast(`Saved EasyBuy settings for ${updated.name}`);
  };

  const enabledCount = useMemo(
    () => gadgetProducts.filter((p) => p.easyBuyEnabled !== false).length,
    [gadgetProducts]
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#111827] border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#00B14F]/15 border border-[#00B14F]/30 flex items-center justify-center text-[#00B14F]">
              <Wallet className="w-4 h-4" />
            </div>
            <h3 className="text-base sm:text-lg font-black text-white">
              EasyBuy Store & Instalment Plans Manager
            </h3>
          </div>
          <p className="text-xs text-gray-400 max-w-2xl">
            Manage EasyBuy eligibility, initial payment amounts, repayment durations, fees, and EasyBuy-specific descriptions using your shared Shop inventory — no duplicate product uploads needed.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="px-3.5 py-2 rounded-xl bg-gray-900 border border-gray-800 text-xs">
            <span className="text-gray-400">EasyBuy Enabled: </span>
            <span className="font-black text-[#00B14F]">
              {enabledCount} / {gadgetProducts.length} Gadgets
            </span>
          </div>
        </div>
      </div>

      {toastMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#00B14F] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Filters Bar */}
      <div className="p-4 rounded-2xl bg-[#111827] border border-gray-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search shared inventory by name, brand or condition..."
            className="w-full bg-gray-900 border border-gray-700 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white focus:border-[#00B14F] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["All", "iPhone", "Android", "Tablets", "Laptops"] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                categoryFilter === cat
                  ? "bg-[#00B14F] text-black border-[#00B14F]"
                  : "bg-gray-900 text-gray-300 border-gray-800 hover:border-gray-700"
              }`}
            >
              {cat === "All" ? "All Categories" : cat === "iPhone" ? "iPhones" : cat}
            </button>
          ))}

          <select
            value={eligibilityFilter}
            onChange={(e) => setEligibilityFilter(e.target.value as any)}
            className="bg-gray-900 border border-gray-700 rounded-xl px-3 py-1.5 text-xs text-white font-bold focus:border-[#00B14F] focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Enabled">EasyBuy Enabled</option>
            <option value="Disabled">EasyBuy Disabled</option>
          </select>
        </div>
      </div>

      {/* Product List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredProducts.map((product) => {
          const isEnabled = product.easyBuyEnabled !== false;
          const stockQty = product.stockQuantity ?? product.quantity ?? 1;
          const isAvailable = product.availability !== "Sold Out" && stockQty > 0;
          const initialPayment = getProductInitialPayment(product);
          const plan = calculateProductEasyBuyPlan(product);

          return (
            <div
              key={product.id}
              className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                isEnabled
                  ? "bg-[#111827] border-gray-800 hover:border-emerald-500/40"
                  : "bg-gray-950/70 border-gray-900 opacity-75"
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className="w-16 h-16 rounded-xl bg-gray-900 border border-gray-800 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                  <img
                    src={resolveImageUrl(
                      product.thumbnail?.secure_url ||
                        product.image ||
                        product.gallery?.[0],
                      { width: 160, brand: product.brand }
                    )}
                    alt={product.name}
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-gray-800 text-gray-300">
                      {product.brand} • {product.condition}
                    </span>
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                        isAvailable
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-red-500/15 text-red-400"
                      }`}
                    >
                      {isAvailable ? `In Stock (${stockQty})` : "Sold Out"}
                    </span>
                  </div>

                  <h4 className="text-sm font-extrabold text-white truncate mt-1">
                    {product.name}
                  </h4>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                    <div>
                      <span className="text-gray-400 text-[11px]">Initial Payment: </span>
                      <span className="font-black text-[#00B14F]">
                        {formatNaira(initialPayment)}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 text-[11px]">Shop Price: </span>
                      <span className="font-semibold text-gray-300">
                        {formatNaira(product.price)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-gray-400">
                    <span>
                      Plans: {plan.availableDurations.join(", ")} {plan.frequencyPluralLabel}
                    </span>
                    <span>•</span>
                    <span>
                      Fee: {plan.applicableFees > 0 ? formatNaira(plan.applicableFees) : "₦0"}
                    </span>
                    {product.easyBuyDescription && (
                      <>
                        <span>•</span>
                        <span className="text-emerald-400 font-semibold">Custom EasyBuy Copy</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-2.5 border-t border-gray-800/80 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={isSavingId === product.id}
                  onClick={() => handleQuickToggle(product)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer flex items-center gap-1.5 ${
                    isEnabled
                      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25"
                      : "bg-gray-800 text-gray-400 border-gray-700 hover:text-white"
                  }`}
                >
                  <Check className={`w-3.5 h-3.5 ${isEnabled ? "opacity-100" : "opacity-30"}`} />
                  <span>{isEnabled ? "EasyBuy Active" : "Enable EasyBuy"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => openConfigureModal(product)}
                  className="px-3.5 py-1.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#00B14F]" />
                  <span>Configure Plan & Copy</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Configure Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveModal}
            className="bg-[#111827] border border-gray-800 rounded-2xl max-w-xl w-full p-5 sm:p-6 space-y-4 shadow-2xl my-8"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-gray-800">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#00B14F]">
                  EasyBuy Product Configuration
                </span>
                <h4 className="text-base font-black text-white mt-0.5">
                  {editingProduct.name} ({editingProduct.condition})
                </h4>
                <p className="text-xs text-gray-400">
                  Regular Shop Price: {formatNaira(editingProduct.price)} • Shared Inventory Stock:{" "}
                  {editingProduct.stockQuantity ?? editingProduct.quantity ?? 1}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1.5 rounded-lg bg-gray-800 text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Eligibility Toggle */}
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-gray-900 border border-gray-800 cursor-pointer">
              <div>
                <span className="text-xs font-extrabold text-white block">
                  Show Product in EasyBuy Store
                </span>
                <span className="text-[11px] text-gray-400">
                  Product will appear in its EasyBuy category collection when in stock.
                </span>
              </div>
              <input
                type="checkbox"
                checked={draftEnabled}
                onChange={(e) => setDraftEnabled(e.target.checked)}
                className="w-4 h-4 accent-[#00B14F] rounded cursor-pointer"
              />
            </label>

            {/* Initial Payment & Fee */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-300 mb-1">
                  Initial Payment (₦)
                </label>
                <input
                  type="number"
                  min="0"
                  step="500"
                  placeholder={`Auto (${draftDepositPercent}%): ${Math.round(
                    (editingProduct.price * draftDepositPercent) / 100
                  )}`}
                  value={draftInitialPayment}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setDraftInitialPayment(v > 0 ? v : "");
                  }}
                  className="w-full bg-gray-900 border border-emerald-500/40 rounded-xl px-3 py-2 text-xs font-extrabold text-emerald-400 focus:border-[#00B14F] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-300 mb-1">
                  Or Deposit %
                </label>
                <select
                  value={draftDepositPercent}
                  onChange={(e) => setDraftDepositPercent(Number(e.target.value) || 30)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-xl px-3 py-2 text-xs text-white font-bold focus:border-[#00B14F] focus:outline-none"
                >
                  <option value={20}>20%</option>
                  <option value={25}>25%</option>
                  <option value={30}>30% (Default)</option>
                  <option value={35}>35%</option>
                  <option value={40}>40%</option>
                  <option value={50}>50%</option>
                  <option value={60}>60%</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-300 mb-1">
                  Applicable Fee (₦)
                </label>
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={draftFee}
                  onChange={(e) => setDraftFee(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full bg-gray-900 border border-gray-700 rounded-xl px-3 py-2 text-xs text-white focus:border-[#00B14F] focus:outline-none"
                />
              </div>
            </div>

            {/* Frequency & Durations */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-300 mb-1.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#00B14F]" />
                  <span>Payment Frequency</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["weekly", "monthly"] as const).map((freq) => (
                    <button
                      key={freq}
                      type="button"
                      onClick={() => {
                        setDraftFrequency(freq);
                        setDraftDurations(freq === "monthly" ? [1, 2, 3] : [4, 8, 12]);
                      }}
                      className={`py-2 rounded-xl text-xs font-extrabold border capitalize cursor-pointer ${
                        draftFrequency === freq
                          ? "bg-[#00B14F] text-black border-[#00B14F]"
                          : "bg-gray-900 text-gray-300 border-gray-800"
                      }`}
                    >
                      {freq}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-300 mb-1.5">
                  Allowed Repayment Durations (
                  {draftFrequency === "monthly" ? "Months" : "Weeks"})
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(draftFrequency === "monthly" ? [1, 2, 3, 4, 6] : [4, 6, 8, 10, 12, 16]).map(
                    (dur) => {
                      const active = draftDurations.includes(dur);
                      return (
                        <button
                          key={dur}
                          type="button"
                          onClick={() => {
                            let next = active
                              ? draftDurations.filter((d) => d !== dur)
                              : [...draftDurations, dur].sort((a, b) => a - b);
                            if (next.length === 0) next = [dur];
                            setDraftDurations(next);
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                            active
                              ? "bg-[#00B14F]/20 text-[#00B14F] border-[#00B14F]"
                              : "bg-gray-900 text-gray-400 border-gray-800"
                          }`}
                        >
                          {dur} {draftFrequency === "monthly" ? (dur === 1 ? "Mo" : "Mos") : "Wks"}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            </div>

            {/* EasyBuy Customer Description */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-gray-300 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-[#00B14F]" />
                  <span>Separate EasyBuy Customer Description</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const effInit =
                      typeof draftInitialPayment === "number" && draftInitialPayment > 0
                        ? draftInitialPayment
                        : Math.round((editingProduct.price * draftDepositPercent) / 100);
                    setDraftDescription(
                      `Take home this verified ${editingProduct.condition} ${
                        editingProduct.name
                      } today through MILITO EasyBuy. Pay your initial payment of ${formatNaira(
                        effInit
                      )} after approval, collect your gadget immediately, and spread the remaining balance across an agreed ${draftFrequency} instalment plan.`
                    );
                  }}
                  className="text-[11px] font-bold text-[#00B14F] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Generate EasyBuy Copy</span>
                </button>
              </div>
              <textarea
                rows={3}
                value={draftDescription}
                onChange={(e) => setDraftDescription(e.target.value)}
                placeholder="Customer-friendly EasyBuy description explaining initial payment after approval and instalment plan..."
                className="w-full bg-gray-900 border border-gray-700 rounded-xl p-3 text-xs text-white focus:border-[#00B14F] focus:outline-none leading-relaxed"
              />
            </div>

            {/* Payment Terms & Collection Conditions */}
            <div>
              <label className="block text-xs font-bold text-gray-300 mb-1">
                Payment Terms & Collection Conditions
              </label>
              <textarea
                rows={2}
                value={draftTerms}
                onChange={(e) => setDraftTerms(e.target.value)}
                placeholder="1. Valid ID required for approval. 2. Pay initial amount after approval to collect your gadget. 3. Complete remaining balance over your selected repayment duration."
                className="w-full bg-gray-900 border border-gray-700 rounded-xl p-3 text-xs text-white focus:border-[#00B14F] focus:outline-none leading-relaxed"
              />
            </div>

            <div className="pt-3 border-t border-gray-800 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-4 py-2 rounded-xl bg-gray-800 text-gray-300 hover:text-white text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#00B14F] hover:bg-[#009241] text-black text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-lg shadow-[#00B14F]/20"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save EasyBuy Settings</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
