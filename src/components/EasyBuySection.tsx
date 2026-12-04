import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  User,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  ShoppingCart,
  Wallet,
  Package,
  Check,
  Search,
  SlidersHorizontal,
  ShieldCheck,
  HardDrive,
  BatteryCharging,
  Calendar,
  FileText,
  Sparkles,
  CheckCircle2,
  Cpu,
  Smartphone,
  Info,
  X,
  Send,
} from "lucide-react";
import {
  Product,
  resolveImageUrl,
  extractProductOriginalImages,
} from "../types";
import { useBranding } from "../context/BrandingContext";
import {
  matchesGadgetShopCategory,
  GadgetShopCategory,
} from "../context/ShopFeaturedCollectionsContext";
import {
  formatNaira,
  isProductEasyBuyEligible,
  getProductInitialPayment,
  calculateProductEasyBuyPlan,
  generateProductEasyBuyApplicationUrl,
} from "../utils/easyBuyUtils";

interface EasyBuySectionProps {
  products?: Product[];
  onExploreStore?: () => void;
  onNavigateCategory?: (category: string) => void;
  onOpenAccount?: () => void;
  onNavigateHome?: () => void;
  onNavigateCars?: () => void;
  onNavigateSwap?: () => void;
  onBack?: () => void;
}

interface EasyBuyCategoryMeta {
  id: GadgetShopCategory;
  label: string;
  collectionHeading: string;
  shortExplanation: string;
  image: string;
}

const EASYBUY_CATEGORIES: EasyBuyCategoryMeta[] = [
  {
    id: "iPhone",
    label: "iPhones",
    collectionHeading: "EasyBuy iPhones",
    shortExplanation:
      "Take home a verified Brand New or Premium UK Used iPhone by paying the initial amount after approval, then spread the remaining balance over flexible instalments.",
    image: "/assets/easybuy/cat-iphones.png",
  },
  {
    id: "Android",
    label: "Android Phones",
    collectionHeading: "EasyBuy Android Phones",
    shortExplanation:
      "Own Samsung Galaxy, Google Pixel, Xiaomi, Tecno and Infinix smartphones with an affordable initial payment after approval and transparent weekly or monthly instalments.",
    image: "/assets/easybuy/cat-android.png",
  },
  {
    id: "Tablets",
    label: "Tablets",
    collectionHeading: "EasyBuy Tablets",
    shortExplanation:
      "Upgrade your work and creativity with Apple iPad and Samsung Galaxy Tab devices. Pay your initial payment upon approval and complete the balance in scheduled parts.",
    image: "/assets/easybuy/cat-tablets.png",
  },
  {
    id: "Laptops",
    label: "Laptops",
    collectionHeading: "EasyBuy Laptops",
    shortExplanation:
      "Get MacBook, HP, Dell and Lenovo laptops for work, school or business today with an agreed initial payment and predictable instalment payments.",
    image: "/assets/easybuy/cat-laptops.png",
  },
];

export default function EasyBuySection({
  products = [],
  onExploreStore,
  onOpenAccount,
  onNavigateHome,
  onNavigateCars,
  onNavigateSwap,
}: EasyBuySectionProps) {
  const { branding } = useBranding();
  const exploreSectionRef = useRef<HTMLDivElement>(null);

  // Internal EasyBuy Store Navigation State:
  // - activeCategory: null = Landing view; GadgetShopCategory = Dedicated Category Collection Page
  // - selectedProduct: Product | null = Dedicated EasyBuy Product Details Page
  const [activeCategory, setActiveCategory] =
    useState<GadgetShopCategory | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Category Collection Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [conditionFilter, setConditionFilter] = useState<
    "All" | "Brand New" | "Premium UK Used"
  >("All");
  const [storageFilter, setStorageFilter] = useState<string>("All");
  const [sortByInitial, setSortByInitial] = useState<
    "Default" | "LowToHigh" | "HighToLow"
  >("Default");

  // Product Detail Page Interactive State
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [selectedDuration, setSelectedDuration] = useState<number>(8);
  const [selectedStorage, setSelectedStorage] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<string>("");

  // EasyBuy Application Modal State
  const [isApplyModalOpen, setIsApplyModalOpen] = useState<boolean>(false);
  const [applicantName, setApplicantName] = useState<string>("");
  const [applicantPhone, setApplicantPhone] = useState<string>("");
  const [applicantLocation, setApplicantLocation] = useState<string>("");

  // Sync live product reference when inventory updates
  const liveSelectedProduct = useMemo(() => {
    if (!selectedProduct) return null;
    return (
      products.find((p) => p.id === selectedProduct.id) || selectedProduct
    );
  }, [products, selectedProduct]);

  // All shared inventory products that are available and enabled for EasyBuy
  const eligibleEasyBuyProducts = useMemo(() => {
    return products.filter(isProductEasyBuyEligible);
  }, [products]);

  // Count per EasyBuy category
  const categoryCounts = useMemo(() => {
    const counts: Record<GadgetShopCategory, number> = {
      iPhone: 0,
      Android: 0,
      Tablets: 0,
      Laptops: 0,
    };
    for (const p of eligibleEasyBuyProducts) {
      for (const cat of EASYBUY_CATEGORIES) {
        if (matchesGadgetShopCategory(p, cat.id)) {
          counts[cat.id] += 1;
        }
      }
    }
    return counts;
  }, [eligibleEasyBuyProducts]);

  // Products for the active EasyBuy Category Collection Page
  const categoryProducts = useMemo(() => {
    if (!activeCategory) return [];
    let list = eligibleEasyBuyProducts.filter((p) =>
      matchesGadgetShopCategory(p, activeCategory)
    );

    if (conditionFilter !== "All") {
      list = list.filter(
        (p) =>
          (p.condition || "").toLowerCase() === conditionFilter.toLowerCase()
      );
    }

    if (storageFilter !== "All") {
      list = list.filter(
        (p) =>
          Array.isArray(p.storageOptions) &&
          p.storageOptions.some(
            (s) => s.toLowerCase() === storageFilter.toLowerCase()
          )
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((p) => {
        const nameMatch = (p.name || "").toLowerCase().includes(q);
        const brandMatch = (p.brand || "").toLowerCase().includes(q);
        const condMatch = (p.condition || "").toLowerCase().includes(q);
        const storageMatch = (p.storageOptions || [])
          .join(" ")
          .toLowerCase()
          .includes(q);
        return nameMatch || brandMatch || condMatch || storageMatch;
      });
    }

    if (sortByInitial === "LowToHigh") {
      list = [...list].sort(
        (a, b) => getProductInitialPayment(a) - getProductInitialPayment(b)
      );
    } else if (sortByInitial === "HighToLow") {
      list = [...list].sort(
        (a, b) => getProductInitialPayment(b) - getProductInitialPayment(a)
      );
    }

    return list;
  }, [
    eligibleEasyBuyProducts,
    activeCategory,
    conditionFilter,
    storageFilter,
    searchQuery,
    sortByInitial,
  ]);

  // Available storage options within the active category for filtering
  const availableStoragesInCategory = useMemo(() => {
    if (!activeCategory) return [];
    const set = new Set<string>();
    eligibleEasyBuyProducts
      .filter((p) => matchesGadgetShopCategory(p, activeCategory))
      .forEach((p) => {
        (p.storageOptions || []).forEach((s) => {
          if (s && s.trim()) set.add(s.trim());
        });
      });
    return Array.from(set);
  }, [eligibleEasyBuyProducts, activeCategory]);

  // Reset product details selections when opening a product
  useEffect(() => {
    if (liveSelectedProduct) {
      setActiveImageIndex(0);
      const plan = calculateProductEasyBuyPlan(liveSelectedProduct);
      setSelectedDuration(plan.duration);
      setSelectedStorage(
        Array.isArray(liveSelectedProduct.storageOptions) &&
          liveSelectedProduct.storageOptions.length > 0
          ? liveSelectedProduct.storageOptions[0]
          : ""
      );
      setSelectedColor(
        Array.isArray(liveSelectedProduct.colorOptions) &&
          liveSelectedProduct.colorOptions.length > 0
          ? liveSelectedProduct.colorOptions[0].name
          : liveSelectedProduct.color || ""
      );
    }
  }, [liveSelectedProduct?.id]);

  const handleOpenCategory = (catKey: GadgetShopCategory) => {
    setSelectedProduct(null);
    setActiveCategory(catKey);
    setSearchQuery("");
    setConditionFilter("All");
    setStorageFilter("All");
    setSortByInitial("Default");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenProductDetails = (product: Product) => {
    setSelectedProduct(product);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleScrollToExplore = () => {
    if (exploreSectionRef.current) {
      exploreSectionRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    } else {
      handleOpenCategory("iPhone");
    }
  };

  const activeCategoryMeta = useMemo(() => {
    if (!activeCategory) return null;
    return (
      EASYBUY_CATEGORIES.find((c) => c.id === activeCategory) ||
      EASYBUY_CATEGORIES[0]
    );
  }, [activeCategory]);

  return (
    <div
      id="easy-buy"
      className="min-h-screen w-full bg-[#F6F3EB] text-[#141B17] pb-24 md:pb-16 selection:bg-[#08632D] selection:text-white"
    >
      {/* =====================================================================
          1. HEADER: Stored MILITO Logo + Retained Site Navigation + Minimal Profile Icon
         ===================================================================== */}
      <header className="w-full pt-4 sm:pt-6 pb-2 px-4 sm:px-8 max-w-6xl mx-auto">
        <div className="flex items-center justify-between gap-4">
          {/* Left: Stored MILITO Logo (from BrandingContext) + EASYBUY sub-label */}
          <button
            type="button"
            onClick={() => {
              if (selectedProduct) {
                setSelectedProduct(null);
              } else if (activeCategory) {
                setActiveCategory(null);
              } else if (onNavigateHome) {
                onNavigateHome();
              }
            }}
            className="flex flex-col items-start text-left group cursor-pointer focus:outline-none"
            aria-label="MILITO EasyBuy Home"
          >
            <div className="flex items-center">
              <img
                src={branding.logoUrl || "/logo.png"}
                alt="MILITO"
                referrerPolicy="no-referrer"
                className="h-8 sm:h-10 w-auto max-w-[160px] object-contain"
              />
            </div>
            <span className="text-[10px] sm:text-[11px] font-bold tracking-[0.26em] text-[#08632D] uppercase mt-0.5 pl-0.5">
              EASYBUY
            </span>
          </button>

          {/* Center (Desktop): Retained Site Navigation */}
          <nav
            aria-label="EasyBuy Site Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-bold text-[#2B352F]"
          >
            <button
              type="button"
              onClick={onNavigateHome}
              className="hover:text-[#08632D] transition-colors cursor-pointer whitespace-nowrap"
            >
              Home
            </button>
            <button
              type="button"
              onClick={onExploreStore}
              className="hover:text-[#08632D] transition-colors cursor-pointer whitespace-nowrap"
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedProduct(null);
                setActiveCategory(null);
              }}
              className="text-[#08632D] font-extrabold border-b-2 border-[#08632D] pb-0.5 whitespace-nowrap cursor-pointer"
            >
              EasyBuy
            </button>
            {onNavigateCars && (
              <button
                type="button"
                onClick={onNavigateCars}
                className="hover:text-[#08632D] transition-colors cursor-pointer whitespace-nowrap"
              >
                Cars
              </button>
            )}
            {onNavigateSwap && (
              <button
                type="button"
                onClick={onNavigateSwap}
                className="hover:text-[#08632D] transition-colors cursor-pointer whitespace-nowrap"
              >
                Swap Phone
              </button>
            )}
          </nav>

          {/* Right: Minimal Account / Profile Icon */}
          <button
            type="button"
            onClick={onOpenAccount}
            aria-label="Account and EasyBuy Profile"
            title="Account"
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#E5E0D4] hover:bg-[#DAD4C5] text-[#141B17] flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-2xs"
          >
            <User className="w-5 h-5 stroke-[2]" />
          </button>
        </div>
      </header>

      {/* =====================================================================
          VIEW 3: DEDICATED EASYBUY PRODUCT DETAILS PAGE
         ===================================================================== */}
      {liveSelectedProduct ? (
        (() => {
          const product = liveSelectedProduct;
          const images = extractProductOriginalImages(product);
          const displayImages =
            images.length > 0
              ? images
              : [resolveImageUrl(product.image, { width: 800, brand: product.brand })].filter(
                  Boolean
                );
          const currentImg =
            displayImages[activeImageIndex] || displayImages[0] || "";
          const plan = calculateProductEasyBuyPlan(product, selectedDuration);
          const stockQty = product.stockQuantity ?? product.quantity ?? 1;
          const isAvailable =
            product.availability !== "Sold Out" && stockQty > 0;

          return (
            <main className="max-w-6xl mx-auto px-4 sm:px-8 pt-2 sm:pt-4 space-y-6">
              {/* Top Breadcrumb / Back Navigation */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EAE5D9] hover:bg-[#DFD9C9] text-[#141B17] text-xs sm:text-sm font-extrabold transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 text-[#08632D]" />
                  <span>
                    Back to{" "}
                    {activeCategoryMeta
                      ? activeCategoryMeta.collectionHeading
                      : "EasyBuy Gadgets"}
                  </span>
                </button>

                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#08632D]/10 border border-[#08632D]/25 text-[#08632D] text-[11px] font-extrabold uppercase tracking-wider">
                    MILITO EasyBuy Verified
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${
                      isAvailable
                        ? "bg-[#DCECDD] text-[#08632D]"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {isAvailable
                      ? `In Stock (${stockQty} available)`
                      : "Sold Out"}
                  </span>
                </div>
              </div>

              {/* Product Details Main Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                {/* LEFT COLUMN: Product Gallery & Technical Specifications (6 cols) */}
                <div className="lg:col-span-6 space-y-5">
                  {/* Main Image Viewer */}
                  <div className="bg-white border border-[#E6E1D5] rounded-3xl p-5 sm:p-8 shadow-[0_8px_28px_rgba(20,27,23,0.04)] flex flex-col items-center">
                    <div className="w-full aspect-square max-h-[380px] flex items-center justify-center overflow-hidden rounded-2xl bg-[#FAF8F3]">
                      {currentImg ? (
                        <img
                          src={currentImg}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          className="max-h-full max-w-full object-contain transition-all duration-300"
                        />
                      ) : (
                        <Smartphone className="w-20 h-20 text-[#9CA69F]" />
                      )}
                    </div>

                    {/* Thumbnail Strip */}
                    {displayImages.length > 1 && (
                      <div className="flex items-center gap-2.5 mt-4 overflow-x-auto max-w-full pb-1">
                        {displayImages.map((imgUrl, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setActiveImageIndex(idx)}
                            className={`w-16 h-16 rounded-xl border-2 p-1.5 bg-[#FAF8F3] shrink-0 transition-all cursor-pointer ${
                              activeImageIndex === idx
                                ? "border-[#08632D] shadow-sm scale-105"
                                : "border-[#E6E1D5] opacity-70 hover:opacity-100"
                            }`}
                          >
                            <img
                              src={imgUrl}
                              alt={`${product.name} view ${idx + 1}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Separate EasyBuy Customer-Friendly Description Card */}
                  <div className="bg-[#FCFBF7] border border-[#E6E1D5] rounded-3xl p-5 sm:p-6 space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-[#DCECDD] text-[#08632D] flex items-center justify-center">
                        <Sparkles className="w-3.5 h-3.5" />
                      </span>
                      <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#08632D]">
                        How You Own This Gadget With EasyBuy
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-[#2A342E] leading-relaxed font-medium">
                      {plan.easyBuyDescription}
                    </p>
                  </div>

                  {/* Connected Technical Specifications */}
                  <div className="bg-white border border-[#E6E1D5] rounded-3xl p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#EFECE4] pb-3">
                      <h3 className="text-sm sm:text-base font-black text-[#141B17]">
                        Technical Specifications
                      </h3>
                      <span className="text-[11px] font-bold text-[#5A665E]">
                        {product.brand} Verified Specs
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-2xl bg-[#FAF8F3] border border-[#EDE8DC]">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6C64] block">
                          Condition
                        </span>
                        <span className="font-extrabold text-[#141B17] mt-0.5 block">
                          {product.condition}
                        </span>
                      </div>

                      <div className="p-3 rounded-2xl bg-[#FAF8F3] border border-[#EDE8DC]">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6C64] block">
                          Storage Capacity
                        </span>
                        <span className="font-extrabold text-[#141B17] mt-0.5 block">
                          {selectedStorage ||
                            (product.storageOptions || []).join(" / ") ||
                            "Standard"}
                        </span>
                      </div>

                      {product.specs?.ram && (
                        <div className="p-3 rounded-2xl bg-[#FAF8F3] border border-[#EDE8DC]">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6C64] block">
                            Memory (RAM)
                          </span>
                          <span className="font-extrabold text-[#141B17] mt-0.5 block">
                            {product.specs.ram}
                          </span>
                        </div>
                      )}

                      {(product.batteryHealth || product.batteryCondition) && (
                        <div className="p-3 rounded-2xl bg-[#FAF8F3] border border-[#EDE8DC]">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6C64] block">
                            Battery Status
                          </span>
                          <span className="font-extrabold text-[#08632D] mt-0.5 block">
                            {product.batteryHealth || product.batteryCondition}
                          </span>
                        </div>
                      )}

                      {product.specs?.screen && (
                        <div className="p-3 rounded-2xl bg-[#FAF8F3] border border-[#EDE8DC]">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6C64] block">
                            Display
                          </span>
                          <span className="font-bold text-[#141B17] mt-0.5 block">
                            {product.specs.screen}
                          </span>
                        </div>
                      )}

                      {product.specs?.chipset && (
                        <div className="p-3 rounded-2xl bg-[#FAF8F3] border border-[#EDE8DC]">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6C64] block">
                            Processor / Chip
                          </span>
                          <span className="font-bold text-[#141B17] mt-0.5 block">
                            {product.specs.chipset}
                          </span>
                        </div>
                      )}

                      {product.specs?.camera && (
                        <div className="p-3 rounded-2xl bg-[#FAF8F3] border border-[#EDE8DC]">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6C64] block">
                            Camera System
                          </span>
                          <span className="font-bold text-[#141B17] mt-0.5 block">
                            {product.specs.camera}
                          </span>
                        </div>
                      )}

                      {product.specs?.batterySize && (
                        <div className="p-3 rounded-2xl bg-[#FAF8F3] border border-[#EDE8DC]">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6C64] block">
                            Battery Capacity
                          </span>
                          <span className="font-bold text-[#141B17] mt-0.5 block">
                            {product.specs.batterySize}
                          </span>
                        </div>
                      )}

                      {(product.network || product.deviceLockStatus) && (
                        <div className="p-3 rounded-2xl bg-[#FAF8F3] border border-[#EDE8DC]">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6C64] block">
                            Network / Lock Status
                          </span>
                          <span className="font-bold text-[#141B17] mt-0.5 block">
                            {product.network || product.deviceLockStatus}
                          </span>
                        </div>
                      )}

                      {(product.faceId || product.fingerprint) && (
                        <div className="p-3 rounded-2xl bg-[#FAF8F3] border border-[#EDE8DC]">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6C64] block">
                            Biometrics
                          </span>
                          <span className="font-bold text-[#141B17] mt-0.5 block">
                            {product.faceId
                              ? `Face ID: ${product.faceId}`
                              : `Fingerprint: ${product.fingerprint}`}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: EasyBuy Payment Breakdown, Duration Selector, Terms & Apply CTA (6 cols) */}
                <div className="lg:col-span-6 space-y-5">
                  <div className="bg-white border border-[#E6E1D5] rounded-3xl p-5 sm:p-7 shadow-[0_10px_32px_rgba(20,27,23,0.06)] space-y-5">
                    {/* Product Title & Condition Badges */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-1 rounded-full bg-[#EFECE3] text-[#141B17] text-[11px] font-extrabold">
                          {product.brand}
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-[#DCECDD] text-[#08632D] text-[11px] font-extrabold">
                          {product.condition}
                        </span>
                        {product.networkCapability && (
                          <span className="px-2.5 py-1 rounded-full bg-[#EFECE3] text-[#2B352F] text-[11px] font-bold">
                            {product.networkCapability}
                          </span>
                        )}
                      </div>

                      <h1 className="text-2xl sm:text-3xl font-black text-[#141B17] tracking-tight">
                        {product.name}
                      </h1>
                    </div>

                    {/* Variant Selector (Storage & Color if multiple exist) */}
                    {Array.isArray(product.storageOptions) &&
                      product.storageOptions.length > 0 && (
                        <div className="space-y-2">
                          <label className="text-xs font-extrabold uppercase tracking-wider text-[#4A554E] block">
                            Storage Variant
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {product.storageOptions.map((storage) => {
                              const active = selectedStorage === storage;
                              return (
                                <button
                                  key={storage}
                                  type="button"
                                  onClick={() => setSelectedStorage(storage)}
                                  className={`px-4 py-2 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                                    active
                                      ? "bg-[#08632D] text-white border-[#08632D] shadow-xs"
                                      : "bg-[#FAF8F3] text-[#141B17] border-[#E2DDD0] hover:border-[#08632D]"
                                  }`}
                                >
                                  {storage}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                    {/* Primary Initial Payment Highlight Box */}
                    <div className="p-5 rounded-2xl bg-gradient-to-br from-[#08632D] to-[#054820] text-white space-y-1.5 shadow-md">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#CBE7D1]">
                          INITIAL PAYMENT (TO COLLECT GADGET)
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-bold">
                          Paid After Approval
                        </span>
                      </div>
                      <div className="text-3xl sm:text-4xl font-black tracking-tight tabular-nums">
                        {formatNaira(plan.initialPayment)}
                      </div>
                      <p className="text-xs text-[#D9EFE0] leading-relaxed">
                        Pay this initial amount after approval to take the{" "}
                        {product.name} home, then pay the remaining balance over
                        your chosen duration below.
                      </p>
                    </div>

                    {/* Selectable Repayment Durations Configured by Admin */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-extrabold uppercase tracking-wider text-[#222B25] flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-[#08632D]" />
                          <span>Select Repayment Duration</span>
                        </label>
                        <span className="text-xs font-bold text-[#08632D] capitalize">
                          {plan.frequency} payments
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5">
                        {plan.availableDurations.map((dur) => {
                          const isSelected = plan.duration === dur;
                          const previewPlan = calculateProductEasyBuyPlan(
                            product,
                            dur
                          );
                          return (
                            <button
                              key={dur}
                              type="button"
                              onClick={() => setSelectedDuration(dur)}
                              className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                                isSelected
                                  ? "bg-[#EAF4EB] border-[#08632D] shadow-xs"
                                  : "bg-[#FAF8F3] border-[#E6E1D5] hover:border-[#08632D]/50"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs sm:text-sm font-black text-[#141B17]">
                                  {dur} {plan.frequencyPluralLabel}
                                </span>
                                {isSelected && (
                                  <span className="w-4 h-4 rounded-full bg-[#08632D] text-white flex items-center justify-center">
                                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] font-extrabold text-[#08632D] mt-1 block tabular-nums">
                                {formatNaira(previewPlan.instalmentAmount)} /{" "}
                                {plan.frequencyUnitLabel}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Full Upfront Financial Commitment Breakdown */}
                    <div className="rounded-2xl bg-[#FAF8F3] border border-[#E6E1D5] p-4 sm:p-5 space-y-3">
                      <div className="flex items-center justify-between border-b border-[#E6E1D5] pb-2.5">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-[#222B25]">
                          Complete EasyBuy Repayment Breakdown
                        </span>
                        <span className="text-[11px] font-bold text-[#08632D]">
                          100% Upfront Disclosure
                        </span>
                      </div>

                      <div className="space-y-2.5 text-xs sm:text-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-[#4A554E] font-medium">
                            Initial Payment (Upfront after approval)
                          </span>
                          <span className="font-extrabold text-[#141B17] tabular-nums">
                            {formatNaira(plan.initialPayment)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-[#4A554E] font-medium">
                            Remaining Balance to Spread
                          </span>
                          <span className="font-extrabold text-[#141B17] tabular-nums">
                            {formatNaira(plan.remainingBalance)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-[#4A554E] font-medium">
                            Repayment Duration & Frequency
                          </span>
                          <span className="font-extrabold text-[#141B17] capitalize">
                            {plan.duration} {plan.frequencyPluralLabel} (
                            {plan.frequency})
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-[#4A554E] font-medium">
                            Applicable Fees
                          </span>
                          <span className="font-bold text-[#141B17] tabular-nums">
                            {plan.applicableFees > 0
                              ? formatNaira(plan.applicableFees)
                              : "₦0 (No hidden fees)"}
                          </span>
                        </div>

                        <div className="pt-2.5 border-t border-[#E6E1D5] flex items-center justify-between">
                          <span className="font-extrabold text-[#08632D]">
                            Instalment Amount ({plan.frequency})
                          </span>
                          <span className="text-base sm:text-lg font-black text-[#08632D] tabular-nums">
                            {formatNaira(plan.instalmentAmount)} /{" "}
                            {plan.frequencyUnitLabel}
                          </span>
                        </div>

                        <div className="pt-2 border-t border-[#E6E1D5] flex items-center justify-between">
                          <span className="font-black text-[#141B17]">
                            Total Payable (Initial + All Instalments)
                          </span>
                          <span className="text-base font-black text-[#141B17] tabular-nums">
                            {formatNaira(plan.totalPayable)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Payment Terms & Collection Conditions */}
                    <div className="rounded-2xl bg-[#F2EFE6] border border-[#E2DDD0] p-4 space-y-2">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#222B25] flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-[#08632D]" />
                        <span>Payment Terms & Collection Conditions</span>
                      </h4>
                      <div className="text-xs text-[#38433C] leading-relaxed whitespace-pre-line font-medium">
                        {plan.easyBuyTerms}
                      </div>
                    </div>

                    {/* Prominent "Apply for EasyBuy" CTA Button */}
                    <div className="pt-1">
                      <button
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => setIsApplyModalOpen(true)}
                        className="w-full py-4 px-6 rounded-2xl bg-[#08632D] hover:bg-[#064E23] active:scale-[0.99] disabled:opacity-50 text-white font-black text-sm sm:text-base shadow-[0_10px_24px_rgba(8,99,45,0.25)] flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                      >
                        <Wallet className="w-5 h-5" />
                        <span>Apply for EasyBuy</span>
                        <ArrowRight className="w-4.5 h-4.5" />
                      </button>
                      <p className="text-[11px] text-center text-[#5A665E] mt-2 font-medium">
                        No upfront payment is charged before your application is reviewed and approved.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* EasyBuy Application Modal */}
              {isApplyModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
                  <div className="bg-[#FCFBF7] border border-[#E2DDD0] rounded-3xl max-w-lg w-full p-5 sm:p-7 space-y-5 shadow-2xl my-8 text-[#141B17]">
                    <div className="flex items-start justify-between gap-3 border-b border-[#E6E1D5] pb-3.5">
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#08632D]">
                          MILITO EASYBUY APPLICATION
                        </span>
                        <h3 className="text-lg sm:text-xl font-black text-[#141B17] mt-0.5">
                          Apply for {product.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsApplyModalOpen(false)}
                        className="p-2 rounded-full bg-[#EAE5D9] hover:bg-[#DDD7C8] text-[#141B17] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Selected Plan Summary inside Modal */}
                    <div className="p-4 rounded-2xl bg-[#EAF4EB] border border-[#C5DEC6] space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[#2E3D33] font-semibold">
                          Gadget & Variant:
                        </span>
                        <span className="font-extrabold text-[#141B17]">
                          {product.name} ({product.condition}
                          {selectedStorage ? ` • ${selectedStorage}` : ""})
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#2E3D33] font-semibold">
                          Initial Payment (After Approval):
                        </span>
                        <span className="font-black text-[#08632D] text-sm">
                          {formatNaira(plan.initialPayment)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#2E3D33] font-semibold">
                          Instalment Plan:
                        </span>
                        <span className="font-extrabold text-[#141B17]">
                          {formatNaira(plan.instalmentAmount)} /{" "}
                          {plan.frequencyUnitLabel} for {plan.duration}{" "}
                          {plan.frequencyPluralLabel}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1.5 border-t border-[#C5DEC6]">
                        <span className="text-[#141B17] font-extrabold">
                          Total Payable:
                        </span>
                        <span className="font-black text-[#141B17]">
                          {formatNaira(plan.totalPayable)}
                        </span>
                      </div>
                    </div>

                    {/* Applicant Quick Info */}
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-extrabold text-[#222B25] mb-1">
                          Your Full Name
                        </label>
                        <input
                          type="text"
                          value={applicantName}
                          onChange={(e) => setApplicantName(e.target.value)}
                          placeholder="e.g. Chinedu Okafor"
                          className="w-full bg-white border border-[#D8D2C5] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#141B17] focus:border-[#08632D] focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-extrabold text-[#222B25] mb-1">
                            Phone / WhatsApp Number
                          </label>
                          <input
                            type="tel"
                            value={applicantPhone}
                            onChange={(e) => setApplicantPhone(e.target.value)}
                            placeholder="e.g. 0803 000 0000"
                            className="w-full bg-white border border-[#D8D2C5] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#141B17] focus:border-[#08632D] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-extrabold text-[#222B25] mb-1">
                            City / State
                          </label>
                          <input
                            type="text"
                            value={applicantLocation}
                            onChange={(e) =>
                              setApplicantLocation(e.target.value)
                            }
                            placeholder="e.g. Ikeja, Lagos"
                            className="w-full bg-white border border-[#D8D2C5] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#141B17] focus:border-[#08632D] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsApplyModalOpen(false)}
                        className="w-full sm:w-auto px-5 py-3 rounded-xl bg-[#EAE5D9] text-[#141B17] text-xs font-extrabold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <a
                        href={generateProductEasyBuyApplicationUrl({
                          product,
                          selectedDuration: plan.duration,
                          selectedStorage,
                          selectedColor,
                          customerName: applicantName.trim(),
                          customerPhone: applicantPhone.trim(),
                          customerLocation: applicantLocation.trim(),
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setIsApplyModalOpen(false)}
                        className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#08632D] hover:bg-[#064E23] text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span>Submit EasyBuy Application</span>
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </main>
          );
        })()
      ) : activeCategory && activeCategoryMeta ? (
        /* =====================================================================
           VIEW 2: EASYBUY CATEGORY COLLECTION PAGES
           - EasyBuy iPhones
           - EasyBuy Android Phones
           - EasyBuy Tablets
           - EasyBuy Laptops
           ===================================================================== */
        <main className="max-w-6xl mx-auto px-4 sm:px-8 pt-2 sm:pt-4 space-y-5 sm:space-y-6">
          {/* Top Back + Category Switcher Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setActiveCategory(null)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EAE5D9] hover:bg-[#DFD9C9] text-[#141B17] text-xs sm:text-sm font-extrabold self-start transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-[#08632D]" />
              <span>EasyBuy Overview</span>
            </button>

            {/* Category Pills to switch between the 4 EasyBuy Collections */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {EASYBUY_CATEGORIES.map((cat) => {
                const isSelected = cat.id === activeCategory;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleOpenCategory(cat.id)}
                    className={`px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                      isSelected
                        ? "bg-[#08632D] text-white shadow-xs"
                        : "bg-[#EAE5D9] hover:bg-[#E0DACA] text-[#141B17]"
                    }`}
                  >
                    <span>{cat.collectionHeading}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-[#D8D1C0] text-[#222B25]"
                      }`}
                    >
                      {categoryCounts[cat.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Collection Heading & Short Explanation */}
          <section className="bg-[#FCFBF7] border border-[#E6E1D5] rounded-3xl p-5 sm:p-7 shadow-[0_8px_28px_rgba(20,27,23,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCECDD] text-[#08632D] text-[10px] sm:text-xs font-extrabold uppercase tracking-wider">
                <Wallet className="w-3.5 h-3.5" />
                <span>PAY INITIAL AMOUNT • SPREAD THE BALANCE</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-[#141B17] tracking-tight">
                {activeCategoryMeta.collectionHeading}
              </h1>
              <p className="text-xs sm:text-sm text-[#38433C] leading-relaxed font-medium">
                {activeCategoryMeta.shortExplanation}
              </p>
            </div>

            <div className="w-24 h-20 sm:w-32 sm:h-24 rounded-2xl bg-[#F3F1EB] border border-[#E4E0D5] p-2 flex items-center justify-center shrink-0 self-start sm:self-center">
              <img
                src={activeCategoryMeta.image}
                alt={activeCategoryMeta.collectionHeading}
                className="w-full h-full object-contain"
              />
            </div>
          </section>

          {/* Optional Relevant Filters Bar */}
          <section className="bg-[#FCFBF7] border border-[#E6E1D5] rounded-2xl p-3.5 sm:p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            {/* Search within category */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#5F6C64] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${activeCategoryMeta.collectionHeading} by model or storage...`}
                className="w-full bg-white border border-[#DED8CA] rounded-xl pl-9 pr-3.5 py-2 text-xs sm:text-sm text-[#141B17] focus:border-[#08632D] focus:outline-none"
              />
            </div>

            {/* Condition, Storage & Initial Payment Sort */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={conditionFilter}
                onChange={(e) => setConditionFilter(e.target.value as any)}
                aria-label="Filter by condition"
                className="bg-white border border-[#DED8CA] rounded-xl px-3 py-2 text-xs font-bold text-[#141B17] focus:border-[#08632D] focus:outline-none"
              >
                <option value="All">All Conditions</option>
                <option value="Brand New">Brand New</option>
                <option value="Premium UK Used">Premium UK Used</option>
              </select>

              {availableStoragesInCategory.length > 0 && (
                <select
                  value={storageFilter}
                  onChange={(e) => setStorageFilter(e.target.value)}
                  aria-label="Filter by storage"
                  className="bg-white border border-[#DED8CA] rounded-xl px-3 py-2 text-xs font-bold text-[#141B17] focus:border-[#08632D] focus:outline-none"
                >
                  <option value="All">All Storage</option>
                  {availableStoragesInCategory.map((stg) => (
                    <option key={stg} value={stg}>
                      {stg}
                    </option>
                  ))}
                </select>
              )}

              <select
                value={sortByInitial}
                onChange={(e) => setSortByInitial(e.target.value as any)}
                aria-label="Sort by initial payment"
                className="bg-white border border-[#DED8CA] rounded-xl px-3 py-2 text-xs font-bold text-[#141B17] focus:border-[#08632D] focus:outline-none"
              >
                <option value="Default">Sort: Featured</option>
                <option value="LowToHigh">Initial Payment: Low to High</option>
                <option value="HighToLow">Initial Payment: High to Low</option>
              </select>
            </div>
          </section>

          {/* EasyBuy Category Product Grid */}
          {categoryProducts.length === 0 ? (
            <div className="bg-[#FCFBF7] border border-[#E6E1D5] rounded-3xl p-8 sm:p-12 text-center space-y-3">
              <p className="text-base font-extrabold text-[#141B17]">
                No EasyBuy gadgets match your current filter in{" "}
                {activeCategoryMeta.collectionHeading}.
              </p>
              <p className="text-xs sm:text-sm text-[#4A554E] max-w-md mx-auto">
                Try clearing your search or switching to another EasyBuy category above.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setConditionFilter("All");
                  setStorageFilter("All");
                }}
                className="px-5 py-2.5 rounded-full bg-[#08632D] text-white text-xs font-extrabold cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
              {categoryProducts.map((product) => {
                // CRITICAL RULE: Only compute & display the INITIAL PAYMENT as the primary card price.
                // Never show the normal Shop selling price on the EasyBuy product card.
                const initialPayment = getProductInitialPayment(product);
                const plan = calculateProductEasyBuyPlan(product);
                const imgUrl = resolveImageUrl(
                  product.thumbnail?.secure_url ||
                    product.thumbnail ||
                    product.image ||
                    product.galleryImages?.[0]?.secure_url ||
                    product.gallery?.[0],
                  { width: 420, brand: product.brand }
                );
                const storageSummary =
                  Array.isArray(product.storageOptions) &&
                  product.storageOptions.length > 0
                    ? product.storageOptions.join(" / ")
                    : "";

                return (
                  <article
                    key={product.id}
                    onClick={() => handleOpenProductDetails(product)}
                    className="group bg-white hover:bg-[#FCFBF7] border border-[#E4DFD3] hover:border-[#08632D] rounded-2xl sm:rounded-3xl p-3 sm:p-4 flex flex-col justify-between transition-all duration-200 shadow-[0_4px_18px_rgba(20,27,23,0.04)] hover:shadow-[0_12px_28px_rgba(8,99,45,0.10)] cursor-pointer"
                  >
                    <div>
                      {/* Top Condition & EasyBuy Plan Pill */}
                      <div className="flex items-center justify-between gap-1.5 mb-2">
                        <span className="px-2 py-0.5 rounded-full bg-[#EFECE3] text-[#141B17] text-[10px] font-extrabold truncate">
                          {product.condition}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#DCECDD] text-[#08632D] text-[9px] sm:text-[10px] font-extrabold whitespace-nowrap">
                          EasyBuy
                        </span>
                      </div>

                      {/* Product Image */}
                      <div className="w-full aspect-square rounded-2xl bg-[#F8F6F0] p-3 flex items-center justify-center overflow-hidden mb-3">
                        {imgUrl ? (
                          <img
                            src={imgUrl}
                            alt={product.name}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <Smartphone className="w-10 h-10 text-[#9CA69F]" />
                        )}
                      </div>

                      {/* Product Name */}
                      <h3 className="text-xs sm:text-base font-black text-[#141B17] group-hover:text-[#08632D] transition-colors line-clamp-2 leading-snug">
                        {product.name}
                      </h3>

                      {/* Variant Information (Storage, RAM, Battery) */}
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        {storageSummary && (
                          <span className="px-2 py-0.5 rounded-md bg-[#F2EFE7] text-[#3A463F] text-[10px] font-bold">
                            {storageSummary}
                          </span>
                        )}
                        {product.specs?.ram && (
                          <span className="px-2 py-0.5 rounded-md bg-[#F2EFE7] text-[#3A463F] text-[10px] font-bold">
                            {product.specs.ram}
                          </span>
                        )}
                        {product.batteryHealth && (
                          <span className="px-2 py-0.5 rounded-md bg-[#EAF4EB] text-[#08632D] text-[10px] font-bold">
                            {product.batteryHealth}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Primary INITIAL PAYMENT Price Block + "View Details" Action */}
                    <div className="mt-3.5 pt-3 border-t border-[#EFECE4] space-y-2.5">
                      <div className="rounded-xl bg-[#EAF4EB] border border-[#CDE3CF] px-2.5 py-2">
                        <span className="block text-[9px] sm:text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#08632D]">
                          INITIAL PAYMENT
                        </span>
                        <span className="block text-sm sm:text-lg font-black text-[#141B17] tabular-nums leading-tight mt-0.5">
                          {formatNaira(initialPayment)}
                        </span>
                        <span className="block text-[10px] font-semibold text-[#3A4D40] mt-0.5">
                          Balance over {plan.availableDurations.join("/")} {plan.frequencyPluralLabel.toLowerCase()}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenProductDetails(product);
                        }}
                        className="w-full py-2.5 px-3 rounded-xl bg-[#08632D] group-hover:bg-[#064E23] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span>View Details</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>
      ) : (
        /* =====================================================================
           VIEW 1: EASYBUY LANDING PAGE
           ===================================================================== */
        <main className="max-w-6xl mx-auto px-4 sm:px-8 space-y-5 sm:space-y-8">
          {/* ===================================================================
              2. HERO SECTION
              Headline: "Take it home today. Pay in parts."
              Supporting text: "Get your preferred gadget with an initial payment, then spread the remaining balance across an agreed payment period."
              Prominent studio smartphone product photograph on the right.
              Primary CTA: "Explore EasyBuy"
             =================================================================== */}
          <section
            aria-label="EasyBuy Hero"
            className="relative pt-2 sm:pt-4 pb-1"
          >
            <div className="grid grid-cols-12 items-center gap-2 sm:gap-8">
              {/* Left Copy Column (7 cols on mobile & desktop to mirror visual reference) */}
              <div className="col-span-7 sm:col-span-7 space-y-3 sm:space-y-5 z-10 pr-1">
                <div className="inline-block px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-[#08632D] text-white text-[9px] sm:text-xs font-extrabold uppercase tracking-[0.07em] shadow-2xs">
                  A SIMPLER WAY TO OWN YOUR GADGET
                </div>

                <h1 className="text-[1.75rem] leading-[1.06] sm:text-5xl lg:text-[3.5rem] font-black tracking-tight text-[#141B17]">
                  <span className="block">Take it home</span>
                  <span className="block">today.</span>
                  <span className="block text-[#08632D] mt-0.5">
                    Pay in parts.
                  </span>
                </h1>

                <p className="text-xs sm:text-base lg:text-lg text-[#2E3832] leading-relaxed font-medium max-w-md">
                  Get your preferred gadget with an initial payment, then spread
                  the remaining balance across an agreed payment period.
                </p>

                <div className="pt-1 sm:pt-2">
                  <button
                    type="button"
                    onClick={handleScrollToExplore}
                    className="inline-flex items-center gap-2 sm:gap-3 px-5 sm:px-7 py-2.5 sm:py-3.5 rounded-full bg-[#065A28] hover:bg-[#086F32] active:scale-[0.98] text-white font-bold text-xs sm:text-base shadow-[0_6px_20px_rgba(8,99,45,0.22)] transition-all cursor-pointer"
                  >
                    <span>Explore EasyBuy</span>
                    <ArrowRight className="w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[2.2]" />
                  </button>
                </div>
              </div>

              {/* Right Studio Smartphone Photograph Column (5 cols) */}
              <div className="col-span-5 sm:col-span-5 flex items-center justify-center relative">
                <div className="relative w-full max-w-[230px] sm:max-w-[340px] lg:max-w-[390px] rounded-2xl overflow-hidden">
                  <img
                    src="/assets/easybuy/hero-phone.png"
                    alt="Flagship smartphone on studio pedestal available on MILITO EasyBuy"
                    className="w-full h-auto object-contain select-none"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* ===================================================================
              3. HOW EASYBUY WORKS ("THE EASYBUY EXPERIENCE")
              Three simple steps using elegant icons and short descriptions:
              1. Choose your gadget.
              2. Pay your initial amount after approval.
              3. Collect your gadget and pay the remaining balance over time.
             =================================================================== */}
          <section
            aria-label="How EasyBuy Works"
            className="bg-[#FCFBF7] border border-[#E9E4D8] rounded-3xl p-4 sm:p-7 lg:p-8 shadow-[0_8px_28px_rgba(20,27,23,0.04)]"
          >
            <h2 className="text-[10px] sm:text-xs font-bold tracking-[0.26em] text-[#222B25] uppercase text-center mb-4 sm:mb-7">
              THE EASYBUY EXPERIENCE
            </h2>

            <div className="grid grid-cols-3 gap-2 sm:gap-6 items-start relative">
              {/* Step 1 */}
              <div className="flex flex-col items-center text-center relative">
                <div className="w-13 h-13 sm:w-16 sm:h-16 rounded-full bg-[#DCECDD] text-[#08632D] flex items-center justify-center mb-3 shadow-2xs">
                  <ShoppingCart className="w-6 h-6 sm:w-7 sm:h-7 stroke-[1.9]" />
                </div>

                {/* Chevron separator to Step 2 */}
                <ChevronRight
                  aria-hidden="true"
                  className="w-4 h-4 sm:w-5 sm:h-5 text-[#222B25] absolute top-4.5 sm:top-5.5 -right-2.5 sm:-right-4 pointer-events-none"
                />

                <div className="flex items-start gap-1.5 sm:gap-2 text-left max-w-[140px] sm:max-w-[210px]">
                  <span className="w-5 h-5 sm:w-5.5 sm:h-5.5 rounded-full bg-[#08632D] text-white text-[11px] sm:text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    1
                  </span>
                  <div>
                    <h3 className="text-xs sm:text-base font-bold text-[#141B17] leading-snug">
                      Choose your gadget
                    </h3>
                    <p className="hidden sm:block text-xs text-[#4A554E] mt-1 leading-relaxed">
                      Select your preferred phone, tablet or laptop.
                    </p>
                  </div>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex flex-col items-center text-center relative">
                <div className="w-13 h-13 sm:w-16 sm:h-16 rounded-full bg-[#DCECDD] text-[#08632D] flex items-center justify-center mb-3 shadow-2xs">
                  <Wallet className="w-6 h-6 sm:w-7 sm:h-7 stroke-[1.9]" />
                </div>

                {/* Chevron separator to Step 3 */}
                <ChevronRight
                  aria-hidden="true"
                  className="w-4 h-4 sm:w-5 sm:h-5 text-[#222B25] absolute top-4.5 sm:top-5.5 -right-2.5 sm:-right-4 pointer-events-none"
                />

                <div className="flex items-start gap-1.5 sm:gap-2 text-left max-w-[140px] sm:max-w-[220px]">
                  <span className="w-5 h-5 sm:w-5.5 sm:h-5.5 rounded-full bg-[#08632D] text-white text-[11px] sm:text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    2
                  </span>
                  <div>
                    <h3 className="text-xs sm:text-base font-bold text-[#141B17] leading-snug">
                      Pay your initial amount
                    </h3>
                    <p className="hidden sm:block text-xs text-[#4A554E] mt-1 leading-relaxed">
                      Pay your initial amount after approval.
                    </p>
                  </div>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex flex-col items-center text-center relative">
                <div className="w-13 h-13 sm:w-16 sm:h-16 rounded-full bg-[#DCECDD] text-[#08632D] flex items-center justify-center mb-3 shadow-2xs">
                  <Package className="w-6 h-6 sm:w-7 sm:h-7 stroke-[1.9]" />
                </div>

                <div className="flex items-start gap-1.5 sm:gap-2 text-left max-w-[140px] sm:max-w-[230px]">
                  <span className="w-5 h-5 sm:w-5.5 sm:h-5.5 rounded-full bg-[#08632D] text-white text-[11px] sm:text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    3
                  </span>
                  <div>
                    <h3 className="text-xs sm:text-base font-bold text-[#141B17] leading-snug">
                      Collect your gadget
                    </h3>
                    <p className="hidden sm:block text-xs text-[#4A554E] mt-1 leading-relaxed">
                      Collect your gadget and pay the remaining balance over
                      time.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ===================================================================
              4. REASSURANCE SECTION
              Communicating that customers can review their initial payment,
              instalment amounts, repayment duration and total cost before committing.
             =================================================================== */}
          <section
            aria-label="Transparent Payment Reassurance"
            className="relative rounded-2xl bg-gradient-to-r from-[#E1EFE1] via-[#DAEADA] to-[#CFE4D1] border border-[#C5DEC6] px-4 sm:px-6 py-4 sm:py-5 overflow-hidden flex items-center justify-between gap-4"
          >
            <div className="space-y-2 sm:space-y-2.5 z-10 max-w-2xl">
              <div className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#08632D] text-white flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
                <p className="text-xs sm:text-sm font-semibold text-[#18241C]">
                  No hidden payment breakdowns.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#08632D] text-white flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
                <p className="text-xs sm:text-sm font-semibold text-[#18241C]">
                  Know your repayment commitment upfront.
                </p>
              </div>

              <p className="text-[11px] sm:text-xs text-[#2B3D31] pl-7.5 leading-relaxed hidden sm:block">
                Review your initial payment, instalment amounts, repayment
                duration and total cost before committing.
              </p>
            </div>

            {/* Right Shield Emblem matching reference visual */}
            <div
              aria-hidden="true"
              className="shrink-0 flex items-center justify-center pr-1 sm:pr-3"
            >
              <div className="w-12 h-14 sm:w-14 sm:h-16 bg-[#9DC1A3]/60 rounded-b-full rounded-t-xl flex items-center justify-center border border-[#8AB391]/50 shadow-inner">
                <Check className="w-6 h-6 sm:w-7 sm:h-7 text-white stroke-[3]" />
              </div>
            </div>
          </section>

          {/* ===================================================================
              5. EXPLORE EASYBUY GADGETS
              Four category cards: iPhones, Android Phones, Tablets and Laptops.
              Tapping any category opens its dedicated EasyBuy Category Collection Page.
             =================================================================== */}
          <section
            ref={exploreSectionRef}
            aria-label="Explore EasyBuy Gadgets"
            className="pt-1 space-y-3.5 sm:space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg sm:text-2xl font-black text-[#141B17] tracking-tight">
                Explore EasyBuy gadgets
              </h2>

              <button
                type="button"
                onClick={() => handleOpenCategory("iPhone")}
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-extrabold text-[#08632D] hover:underline cursor-pointer"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:gap-4">
              {EASYBUY_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleOpenCategory(cat.id)}
                  className="group bg-[#F3F1EB] hover:bg-white border border-[#E4E0D5] hover:border-[#08632D]/50 rounded-2xl p-2 sm:p-4 transition-all duration-200 flex flex-col justify-between cursor-pointer active:scale-[0.98] shadow-2xs hover:shadow-md text-left"
                >
                  <div className="w-full aspect-[4/3] flex items-center justify-center overflow-hidden rounded-xl bg-[#F3F1EB] mb-2 sm:mb-3">
                    <img
                      src={cat.image}
                      alt={cat.label}
                      loading="lazy"
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>

                  <div className="w-full flex items-center justify-between gap-1 pt-0.5">
                    <div className="min-w-0">
                      <span className="text-[10px] sm:text-sm font-extrabold text-[#141B17] group-hover:text-[#08632D] leading-tight truncate block">
                        {cat.label}
                      </span>
                      {categoryCounts[cat.id] > 0 && (
                        <span className="hidden sm:block text-[11px] font-semibold text-[#5A665E]">
                          {categoryCounts[cat.id]} available
                        </span>
                      )}
                    </div>
                    <span className="w-4.5 h-4.5 sm:w-6 sm:h-6 rounded-full bg-[#DFDBD0] group-hover:bg-[#08632D] text-[#141B17] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                      <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.5]" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* ===================================================================
              6. ACCOUNT ACCESS
              Subtle "Already using EasyBuy? Track your payments" link
             =================================================================== */}
          <div className="pt-2 pb-4 flex justify-center">
            <button
              type="button"
              onClick={onOpenAccount}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#3A463F] hover:text-[#08632D] transition-colors cursor-pointer group"
            >
              <span>Already using EasyBuy?</span>
              <span className="text-[#08632D] font-extrabold underline underline-offset-4 group-hover:text-[#064E23]">
                Track your payments
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#08632D] group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </main>
      )}
    </div>
  );
}
