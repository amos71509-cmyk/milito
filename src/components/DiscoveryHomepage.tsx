import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  ShoppingBag,
  RefreshCw,
  Zap,
  Car,
  Smartphone,
  Tablet,
  Laptop,
  Watch,
  Cable,
  ShieldCheck,
  Lock,
  Truck,
  Headset,
  ArrowRight,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Sparkles,
  CheckCircle2,
  HelpCircle,
  Package,
  MessageSquare,
} from "lucide-react";
import { Product, resolveImageUrl } from "../types";
import { useDiscoveryCards } from "../context/DiscoveryCardsContext";
import PublicTestimonialsSection from "./testimonials/PublicTestimonialsSection";
import { FAQS } from "../data";
import { MILITO_WHATSAPP_CLEAN_NUMBER } from "../utils/whatsapp";

interface DiscoveryHomepageProps {
  products: Product[];
  onNavigateShopCategory: (category: string, search?: string) => void;
  onNavigateCarsCollection: (make: string, modelSearch?: string) => void;
  onNavigateEasyBuy: () => void;
  onNavigateSwapDeals: () => void;
  onOpenTracker?: () => void;
}

interface BannerSlide {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  imageUrl: string;
  imageAlt: string;
  onAction: () => void;
}

export default function DiscoveryHomepage({
  products = [],
  onNavigateShopCategory,
  onNavigateCarsCollection,
  onNavigateEasyBuy,
  onNavigateSwapDeals,
  onOpenTracker,
}: DiscoveryHomepageProps) {
  const { config: discoveryConfig } = useDiscoveryCards();

  const safeProducts = useMemo(() => (Array.isArray(products) ? products : []), [products]);

  // Separate gadget and vehicle records from existing project catalog
  const gadgetProducts = useMemo(
    () => safeProducts.filter((p) => p && (p.productType || "phone") !== "vehicle"),
    [safeProducts]
  );
  const vehicleProducts = useMemo(
    () => safeProducts.filter((p) => p && p.productType === "vehicle"),
    [safeProducts]
  );

  // Helper to extract the best real image from a Product record
  const getProductImage = useCallback((prod?: Product, fallbackUrl = "/discovery-cards/iphone.webp"): string => {
    if (!prod) return fallbackUrl;
    const raw =
      prod.thumbnail?.secure_url ||
      (typeof prod.thumbnail === "string" ? prod.thumbnail : "") ||
      prod.image ||
      prod.galleryImages?.[0]?.secure_url ||
      prod.gallery?.[0] ||
      fallbackUrl;
    return resolveImageUrl(raw, { width: 800, brand: prod.brand });
  }, []);

  // Representative real images resolved from existing catalog & DiscoveryCardsContext
  const repImages = useMemo(() => {
    const cardsMap = discoveryConfig?.cards;
    const iphoneCard = cardsMap?.iphone;
    const androidCard = cardsMap?.android;
    const ipadCard = cardsMap?.ipad;
    const watchCard = cardsMap?.wrist;

    const iphoneProd =
      gadgetProducts.find(
        (p) =>
          (p.name || "").toLowerCase().includes("iphone 17") ||
          (p.name || "").toLowerCase().includes("iphone 15")
      ) || gadgetProducts.find((p) => (p.brand || "").toLowerCase().includes("apple"));

    const samsungProd =
      gadgetProducts.find(
        (p) =>
          (p.name || "").toLowerCase().includes("s24") ||
          (p.brand || "").toLowerCase().includes("samsung")
      ) || gadgetProducts.find((p) => !(p.brand || "").toLowerCase().includes("apple"));

    const pixelProd =
      gadgetProducts.find(
        (p) =>
          (p.brand || "").toLowerCase().includes("google") ||
          (p.name || "").toLowerCase().includes("pixel")
      ) || samsungProd;

    const tabletProd = gadgetProducts.find(
      (p) =>
        (p.name || "").toLowerCase().includes("ipad") ||
        (p.name || "").toLowerCase().includes("tab")
    );

    const laptopProd = gadgetProducts.find(
      (p) =>
        (p.name || "").toLowerCase().includes("macbook") ||
        (p.name || "").toLowerCase().includes("laptop")
    );

    const watchProd = gadgetProducts.find((p) => (p.name || "").toLowerCase().includes("watch"));

    const accessoryProd = gadgetProducts.find(
      (p) =>
        (p.name || "").toLowerCase().includes("charger") ||
        (p.name || "").toLowerCase().includes("airpod") ||
        (p.name || "").toLowerCase().includes("adapter") ||
        (p.name || "").toLowerCase().includes("case")
    );

    const featuredVehicle =
      vehicleProducts.find((v) => (v.brand || "").toLowerCase().includes("mercedes")) ||
      vehicleProducts[0];

    return {
      iphone: iphoneCard?.imageUrl || getProductImage(iphoneProd, "/discovery-cards/iphone.webp"),
      iphoneProdPhoto: getProductImage(iphoneProd, iphoneCard?.imageUrl || "/discovery-cards/iphone.webp"),
      android: androidCard?.imageUrl || getProductImage(samsungProd, "/discovery-cards/android.jpg"),
      samsungPhoto: getProductImage(samsungProd, androidCard?.imageUrl || "/discovery-cards/android.jpg"),
      pixelPhoto: getProductImage(pixelProd, androidCard?.imageUrl || "/discovery-cards/android.jpg"),
      tablet: ipadCard?.imageUrl || getProductImage(tabletProd, "/discovery-cards/ipad.jpg"),
      laptop: laptopProd
        ? getProductImage(laptopProd, "/discovery-cards/ipad.jpg")
        : "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80",
      smartwatch: watchCard?.imageUrl || getProductImage(watchProd, "/discovery-cards/wrist.jpg"),
      accessories: accessoryProd
        ? getProductImage(
            accessoryProd,
            "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80"
          )
        : "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80",
      vehicleHero: getProductImage(
        featuredVehicle,
        "https://res.cloudinary.com/militotech/image/upload/v1787131538/militotech/products/vehicles/gle43_1_w3cf6a.jpg"
      ),
    };
  }, [discoveryConfig, gadgetProducts, vehicleProducts, getProductImage]);

  // =========================================================================
  // 2. AUTOMATIC SWIPEABLE PROMOTIONAL BANNER
  // Covers: gadget arrivals, new technology, swap promotions, EasyBuy announcements, vehicle arrivals
  // =========================================================================
  const bannerSlides = useMemo<BannerSlide[]>(
    () => [
      {
        id: "gadget-arrivals",
        tag: "Gadget Arrivals",
        title: "Flagship iPhone & Android Arrivals",
        subtitle:
          "Discover factory-unlocked smartphones verified through our 35-point hardware inspection.",
        ctaLabel: "Shop Gadgets",
        imageUrl: repImages.iphoneProdPhoto,
        imageAlt: "MILITO Flagship Smartphone Arrivals",
        onAction: () => onNavigateShopCategory("All", ""),
      },
      {
        id: "new-technology",
        tag: "New Technology",
        title: "Next-Gen iPads, Laptops & Wearables",
        subtitle:
          "Explore high-display tablets, pro workstations, and smartwatches for work and lifestyle.",
        ctaLabel: "Explore Tech",
        imageUrl: repImages.tablet,
        imageAlt: "MILITO Tablets Laptops and Smartwatches",
        onAction: () => onNavigateShopCategory("Tablets", ""),
      },
      {
        id: "swap-promotions",
        tag: "Swap Promotions",
        title: "Swap Your Current Phone for an Instant Upgrade",
        subtitle:
          "Trade in your existing device with transparent valuation and upgrade seamlessly to a newer model.",
        ctaLabel: "Start Phone Swap",
        imageUrl: repImages.samsungPhoto,
        imageAlt: "MILITO Phone Swap and Trade-In",
        onAction: onNavigateSwapDeals,
      },
      {
        id: "easybuy-announcements",
        tag: "EasyBuy Financing",
        title: "Can't Pay Once? Pay Small Small.",
        subtitle:
          "Start with a 30% or 50% deposit and spread your balance across 4, 8, or 12 convenient weekly installments.",
        ctaLabel: "Access EasyBuy",
        imageUrl: repImages.iphone,
        imageAlt: "MILITO EasyBuy Flexible Weekly Plan",
        onAction: onNavigateEasyBuy,
      },
      {
        id: "vehicle-arrivals",
        tag: "Vehicle Arrivals",
        title: "Verified Imported & Local Automobiles",
        subtitle:
          "Clean-title Toyota, Mercedes-Benz, BMW, and Lexus arrivals with full customs duty verification.",
        ctaLabel: "Explore Cars",
        imageUrl: repImages.vehicleHero,
        imageAlt: "MILITO Imported Automobiles Collection",
        onAction: () => onNavigateCarsCollection("All", ""),
      },
    ],
    [
      repImages,
      onNavigateShopCategory,
      onNavigateSwapDeals,
      onNavigateEasyBuy,
      onNavigateCarsCollection,
    ]
  );

  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const touchDeltaXRef = useRef<number>(0);

  const slideCount = bannerSlides.length;

  const nextSlide = useCallback(() => {
    setActiveSlide((prev) => (prev + 1) % slideCount);
  }, [slideCount]);

  const prevSlide = useCallback(() => {
    setActiveSlide((prev) => (prev - 1 + slideCount) % slideCount);
  }, [slideCount]);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slideCount);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [isPaused, slideCount]);

  const handleTouchStart = (clientX: number, clientY: number) => {
    setIsPaused(true);
    touchStartXRef.current = clientX;
    touchStartYRef.current = clientY;
    touchDeltaXRef.current = 0;
  };

  const handleTouchMove = (clientX: number, clientY: number) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const dx = clientX - touchStartXRef.current;
    const dy = clientY - touchStartYRef.current;
    if (Math.abs(dx) > Math.abs(dy)) {
      touchDeltaXRef.current = dx;
    }
  };

  const handleTouchEnd = () => {
    const dx = touchDeltaXRef.current;
    if (Math.abs(dx) > 40) {
      if (dx < 0) {
        nextSlide();
      } else {
        prevSlide();
      }
    }
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    touchDeltaXRef.current = 0;
    setIsPaused(false);
  };

  // =========================================================================
  // 3. FOUR CLEAR SERVICE SHORTCUTS: Shop Gadgets, Swap Phone, EasyBuy, Explore Cars
  // Matches the attached reference design (03 · QUICK SERVICES / "What would you like to do?")
  // =========================================================================
  const quickServices = useMemo(
    () => [
      {
        id: "service-shop-gadgets",
        title: "Shop Gadgets",
        subtitle: "Verified phones, tablets, laptops & gear",
        icon: ShoppingBag,
        onClick: () => onNavigateShopCategory("All", ""),
      },
      {
        id: "service-swap-phone",
        title: "Swap Phone",
        subtitle: "Trade in your phone for instant credit",
        icon: RefreshCw,
        onClick: onNavigateSwapDeals,
      },
      {
        id: "service-easybuy",
        title: "EasyBuy",
        subtitle: "Flexible 4, 8 or 12-week payment plans",
        icon: Zap,
        onClick: onNavigateEasyBuy,
      },
      {
        id: "service-explore-cars",
        title: "Explore Cars",
        subtitle: "Verified imported & local automobiles",
        icon: Car,
        onClick: () => onNavigateCarsCollection("All", ""),
      },
    ],
    [onNavigateShopCategory, onNavigateSwapDeals, onNavigateEasyBuy, onNavigateCarsCollection]
  );

  // =========================================================================
  // 4. GADGET DISCOVERY GALLERY: iPhone, Android, Tablets, Laptops, Accessories, Smartwatches
  // Strictly discovery navigation entrances — zero prices, zero Add to Cart buttons
  // =========================================================================
  const gadgetDiscoveryGallery = useMemo(
    () => [
      {
        id: "gallery-iphone",
        title: "iPhone",
        subtitle: "Factory-Unlocked Apple iPhone Flagships",
        tag: "Apple iOS",
        icon: Smartphone,
        imageUrl: repImages.iphone,
        onClick: () => onNavigateShopCategory("iPhone", ""),
      },
      {
        id: "gallery-android",
        title: "Android",
        subtitle: "Samsung Galaxy, Google Pixel & Flagships",
        tag: "Android OS",
        icon: Smartphone,
        imageUrl: repImages.android,
        onClick: () => onNavigateShopCategory("Android", ""),
      },
      {
        id: "gallery-tablets",
        title: "Tablets",
        subtitle: "Apple iPad Pro, iPad Air, Mini & Galaxy Tab",
        tag: "Creative Displays",
        icon: Tablet,
        imageUrl: repImages.tablet,
        onClick: () => onNavigateShopCategory("Tablets", ""),
      },
      {
        id: "gallery-laptops",
        title: "Laptops",
        subtitle: "MacBook Pro, MacBook Air & Executive Laptops",
        tag: "Workstations",
        icon: Laptop,
        imageUrl: repImages.laptop,
        onClick: () => onNavigateShopCategory("Laptops", ""),
      },
      {
        id: "gallery-accessories",
        title: "Accessories",
        subtitle: "Original Fast Chargers, Cases, Audio & Cables",
        tag: "Essentials",
        icon: Cable,
        imageUrl: repImages.accessories,
        onClick: () => onNavigateShopCategory("Accessories", ""),
      },
      {
        id: "gallery-smartwatches",
        title: "Smartwatches",
        subtitle: "Apple Watch Ultra, Series & Smart Wearables",
        tag: "Wearables",
        icon: Watch,
        imageUrl: repImages.smartwatch,
        onClick: () => onNavigateShopCategory("Smartwatches", ""),
      },
    ],
    [repImages, onNavigateShopCategory]
  );

  // =========================================================================
  // 5. AUTOMOBILE DISCOVERY GALLERY
  // Populated dynamically from actual available vehicle listings in products
  // =========================================================================
  const automobileDiscoveryGallery = useMemo(() => {
    const cards: Array<{
      id: string;
      brand: string;
      title: string;
      subtitle: string;
      badge: string;
      imageUrl: string;
      modelSearch: string;
    }> = [];

    const seenKeys = new Set<string>();

    // Group actual available vehicle listings by brand / flagship model line
    vehicleProducts.forEach((v) => {
      const brand = (v.brand || "Automobile").trim();
      const rawName = (v.name || "").trim();
      const brandLower = brand.toLowerCase();

      // Determine clean representative collection key so we show distinct brands/models from real listings
      let collectionKey = brandLower;
      let displayTitle = brand;
      let modelSearch = "";

      if (brandLower === "toyota" && rawName.toLowerCase().includes("camry")) {
        collectionKey = "toyota-camry";
        displayTitle = "Toyota Camry";
        modelSearch = "Camry";
      } else if (brandLower === "mercedes-benz") {
        collectionKey = "mercedes-benz";
        displayTitle = "Mercedes-Benz";
        modelSearch = "";
      } else if (brandLower === "bmw") {
        collectionKey = "bmw";
        displayTitle = rawName && !rawName.toLowerCase().startsWith("bmw") ? `BMW ${rawName}` : rawName || "BMW";
        modelSearch = "";
      } else if (brandLower === "lexus") {
        collectionKey = "lexus";
        displayTitle = rawName && !rawName.toLowerCase().startsWith("lexus") ? `Lexus ${rawName}` : rawName || "Lexus";
        modelSearch = "";
      } else {
        collectionKey = brandLower;
        displayTitle = rawName && !rawName.toLowerCase().includes(brandLower) ? `${brand} ${rawName}` : rawName || brand;
      }

      if (seenKeys.has(collectionKey)) return;
      seenKeys.add(collectionKey);

      const brandCount = vehicleProducts.filter(
        (item) => (item.brand || "").trim().toLowerCase() === brandLower
      ).length;

      const yearRange = v.year ? `${v.year} Model Series` : "Verified Clean Title";
      const conditionText = v.condition || "Foreign Used";

      cards.push({
        id: `auto-gallery-${v.id}`,
        brand,
        title: displayTitle,
        subtitle: `${conditionText} • ${yearRange}${brandCount > 1 ? ` (${brandCount} Available)` : ""}`,
        badge: brand,
        imageUrl: getProductImage(v),
        modelSearch,
      });
    });

    return cards;
  }, [vehicleProducts, getProductImage]);

  // =========================================================================
  // 6. WHY CHOOSE MILITO TRUST SECTION
  // =========================================================================
  const trustPillars = useMemo(
    () => [
      {
        id: "genuine-products",
        title: "35-Point Certified Quality",
        description:
          "Every device undergoes our 35-point hardware inspection and every vehicle is verified for clean title and customs clearance.",
        icon: ShieldCheck,
      },
      {
        id: "secure-payments",
        title: "Secure & Transparent Payments",
        description:
          "Protected checkout, verified corporate bank transfers, and instant private tracking codes for every transaction.",
        icon: Lock,
      },
      {
        id: "nationwide-delivery",
        title: "Insured Nationwide Delivery",
        description:
          "Fast, tracked dispatch from our Lagos and Abuja hubs to all 36 states across Nigeria.",
        icon: Truck,
      },
      {
        id: "customer-support",
        title: "Walk-In & Live Support",
        description:
          "Physical offices in Computer Village Ikeja (Lagos) & Wuse 2 (Abuja) plus responsive WhatsApp human specialists.",
        icon: Headset,
      },
    ],
    []
  );

  // =========================================================================
  // 7. HELP / FAQ SHORTCUT ITEMS
  // =========================================================================
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const topFaqs = useMemo(() => FAQS.slice(0, 4), []);

  const currentBanner = bannerSlides[activeSlide] || bannerSlides[0];

  const scrollToGadgetGallery = () => {
    const el = document.getElementById("gadget-discovery-gallery");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <main id="hero" className="bg-[#F8FAFC] text-[#1A2025] min-h-screen">
      {/* =====================================================================
          SECTION 2: AUTOMATIC SWIPEABLE PROMOTIONAL BANNER
         ===================================================================== */}
      <section
        aria-label="Promotional Highlights Carousel"
        className="pt-3 sm:pt-5 pb-3 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto"
      >
        <div
          className="relative rounded-2xl sm:rounded-3xl overflow-hidden bg-[#1A2025] text-white shadow-[0_12px_36px_rgba(26,32,37,0.16)] border border-gray-800 select-none touch-pan-y"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={(e) => {
            if (e.touches && e.touches[0]) {
              handleTouchStart(e.touches[0].clientX, e.touches[0].clientY);
            }
          }}
          onTouchMove={(e) => {
            if (e.touches && e.touches[0]) {
              handleTouchMove(e.touches[0].clientX, e.touches[0].clientY);
            }
          }}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          onMouseDown={(e) => {
            if ((e.target as HTMLElement).closest("button")) return;
            handleTouchStart(e.clientX, e.clientY);
          }}
          onMouseMove={(e) => {
            if (touchStartXRef.current !== null) {
              handleTouchMove(e.clientX, e.clientY);
            }
          }}
          onMouseUp={handleTouchEnd}
        >
          {/* Full-bleed representative background image */}
          <img
            key={currentBanner.id}
            src={currentBanner.imageUrl}
            alt={currentBanner.imageAlt}
            className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 scale-105"
          />

          {/* Contrast gradient overlay: darker where the write-up sits for crisp readability, brighter on the opposite/outer area so the photo shines through */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(95deg, rgba(10,16,22,0.88) 0%, rgba(10,16,22,0.82) 48%, rgba(10,16,22,0.35) 100%), linear-gradient(180deg, rgba(10,16,22,0.20) 0%, rgba(10,16,22,0.82) 100%)",
            }}
          />

          {/* Subtle left highlight glow so the left edge feels slightly lifted while keeping text high-contrast */}
          <div className="absolute -top-20 -left-16 w-64 h-64 rounded-full bg-[#00B14F]/20 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col justify-between min-h-[245px] sm:min-h-[310px] md:min-h-[360px] p-5 sm:p-8 lg:p-10">
            {/* Write-up written directly on top of the background image */}
            <div className="max-w-xl space-y-2.5 sm:space-y-4 my-auto">
              <div className="inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-md bg-black/45 backdrop-blur-xs border border-[#00B14F]/50 text-[#00B14F] text-[10px] sm:text-xs font-black uppercase tracking-wider">
                <Sparkles className="w-3 h-3 flex-shrink-0" />
                <span>{currentBanner.tag}</span>
              </div>

              <h1 className="text-xl sm:text-3xl md:text-4xl font-black tracking-tight leading-tight text-white drop-shadow-sm line-clamp-2">
                {currentBanner.title}
              </h1>

              <p className="text-xs sm:text-sm md:text-base text-gray-100/95 leading-relaxed line-clamp-2 sm:line-clamp-3 max-w-lg drop-shadow-xs">
                {currentBanner.subtitle}
              </p>

              <div className="pt-1 sm:pt-2">
                <button
                  type="button"
                  onClick={currentBanner.onAction}
                  className="inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-[#00B14F] hover:brightness-110 active:scale-95 text-[#1A2025] font-black text-xs sm:text-sm tracking-wide transition-all cursor-pointer shadow-lg shadow-black/30"
                >
                  <span>{currentBanner.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
                </button>
              </div>
            </div>
          </div>

          {/* Prev / Next Controls + Pagination Dots Bar */}
          <div className="relative z-10 px-5 sm:px-8 pb-4 sm:pb-5 flex items-center justify-between gap-4">
            {/* Pagination Dots */}
            <div className="flex items-center gap-1.5 sm:gap-2" role="tablist" aria-label="Carousel Slides">
              {bannerSlides.map((slide, idx) => {
                const isCurrent = idx === activeSlide;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    aria-label={`Slide ${idx + 1}: ${slide.tag}`}
                    onClick={() => setActiveSlide(idx)}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      isCurrent
                        ? "w-6 sm:w-8 bg-[#00B14F]"
                        : "w-2 bg-white/40 hover:bg-white/75"
                    }`}
                  />
                );
              })}
            </div>

            {/* Manual Prev / Next Arrow Buttons */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Previous promotional slide"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/40 hover:bg-black/65 backdrop-blur-xs border border-white/25 flex items-center justify-center text-white transition cursor-pointer active:scale-95"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Next promotional slide"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/40 hover:bg-black/65 backdrop-blur-xs border border-white/25 flex items-center justify-center text-white transition cursor-pointer active:scale-95"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 3: FOUR CLEAR SERVICE SHORTCUTS (QUICK SERVICES)
          Clean white / transparent background with green headings & titles:
          Shop Gadgets, Swap Phone, EasyBuy, Explore Cars
         ===================================================================== */}
      <section
        aria-label="Quick Services — What would you like to do?"
        className="py-4 sm:py-6 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto"
      >
        <div className="relative">
          {/* Header Badge & Question in Green Text on White/No Background */}
          <div className="mb-4 sm:mb-6">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#00B14F]/10 border border-[#00B14F]/30 text-[#00B14F] text-[10px] sm:text-xs font-extrabold uppercase tracking-widest">
              QUICK SERVICES
            </span>
            <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#00B14F] tracking-tight mt-2.5">
              What would you like to do?
            </h2>
          </div>

          {/* 2x2 Grid on Mobile, 4 Columns on Desktop */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {quickServices.map((service) => {
              const Icon = service.icon;
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={service.onClick}
                  className="group text-left p-4 sm:p-5 rounded-2xl bg-white hover:bg-[#00B14F]/[0.03] border border-gray-200/90 hover:border-[#00B14F] shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between cursor-pointer active:scale-[0.98]"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#00B14F]/10 group-hover:bg-[#00B14F] text-[#00B14F] group-hover:text-white flex items-center justify-center transition-colors duration-200 mb-3.5">
                    <Icon className="w-5 h-5 stroke-[2]" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm sm:text-base font-extrabold text-[#00B14F] transition-colors">
                        {service.title}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#00B14F] group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                    </div>
                    <p className="text-[11px] sm:text-xs text-gray-600 mt-1 leading-snug line-clamp-2">
                      {service.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Centered Circular Downward Scroll Indicator */}
          <div className="mt-5 sm:mt-7 flex justify-center">
            <button
              type="button"
              onClick={scrollToGadgetGallery}
              aria-label="Scroll to Gadget Discovery Gallery"
              className="w-10 h-10 rounded-full border border-[#00B14F]/30 hover:border-[#00B14F] bg-white hover:bg-[#00B14F]/10 text-[#00B14F] flex items-center justify-center shadow-2xs transition-all cursor-pointer active:scale-95"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 4: GADGET DISCOVERY GALLERY
          iPhone, Android, Tablets, Laptops, Accessories and Smartwatches
         ===================================================================== */}
      <section
        id="gadget-discovery-gallery"
        aria-label="Gadget Discovery Gallery"
        className="py-6 sm:py-9 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto"
      >
        <div className="flex items-end justify-between mb-4 sm:mb-6">
          <div>
            <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-widest text-[#00B14F] block mb-0.5">
              GADGET DISCOVERY GALLERY
            </span>
            <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-[#1A2025] tracking-tight">
              Explore Gadgets by Category
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateShopCategory("All", "")}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#1A2025] hover:text-[#00B14F] transition-colors cursor-pointer"
          >
            <span>Open Full Shop</span>
            <ArrowRight className="w-4 h-4 text-[#00B14F]" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
          {gadgetDiscoveryGallery.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={item.onClick}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    item.onClick();
                  }
                }}
                className="group bg-white rounded-2xl border border-gray-200/90 hover:border-[#00B14F] overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col cursor-pointer active:scale-[0.99]"
              >
                {/* Representative Category Photo */}
                <div className="relative aspect-[16/11] w-full bg-gray-100 overflow-hidden">
                  <img
                    src={item.imageUrl}
                    alt={`${item.title} Discovery Collection`}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md bg-[#1A2025]/85 backdrop-blur-xs text-white text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1">
                    <Icon className="w-3 h-3 text-[#00B14F]" />
                    <span>{item.tag}</span>
                  </span>
                </div>

                {/* Discovery Entrance Footer */}
                <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between bg-white">
                  <div>
                    <h3 className="text-sm sm:text-lg font-black text-[#1A2025] group-hover:text-[#00B14F] transition-colors leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                      {item.subtitle}
                    </p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-xs font-extrabold text-[#1A2025] group-hover:text-[#00B14F]">
                    <span>Explore {item.title}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#00B14F] group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          SECTION 5: AUTOMOBILE DISCOVERY GALLERY
          Populated from actual available vehicle listings in the database
         ===================================================================== */}
      <section
        id="automobile-discovery-gallery"
        aria-label="Automobile Discovery Gallery"
        className="py-6 sm:py-9 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto"
      >
        <div className="flex items-end justify-between mb-4 sm:mb-6">
          <div>
            <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-widest text-[#00B14F] flex items-center gap-1.5 mb-0.5">
              <Car className="w-3.5 h-3.5" />
              <span>AUTOMOBILE DISCOVERY GALLERY</span>
            </span>
            <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-[#1A2025] tracking-tight">
              Explore Imported & Verified Vehicles
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateCarsCollection("All", "")}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#1A2025] hover:text-[#00B14F] transition-colors cursor-pointer"
          >
            <span>All Vehicles ({vehicleProducts.length})</span>
            <ArrowRight className="w-4 h-4 text-[#00B14F]" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
          {automobileDiscoveryGallery.map((car) => (
            <div
              key={car.id}
              role="button"
              tabIndex={0}
              onClick={() => onNavigateCarsCollection(car.brand, car.modelSearch)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onNavigateCarsCollection(car.brand, car.modelSearch);
                }
              }}
              className="group bg-white rounded-2xl border border-gray-200/90 hover:border-[#00B14F] overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col cursor-pointer active:scale-[0.99]"
            >
              {/* Representative Vehicle Image from Live Database */}
              <div className="relative aspect-[4/3] w-full bg-[#1A2025] overflow-hidden">
                <img
                  src={car.imageUrl}
                  alt={car.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#00B14F] text-[#1A2025] text-[10px] font-black uppercase tracking-wider">
                  {car.badge}
                </span>
              </div>

              {/* Discovery Entrance Footer */}
              <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between bg-white">
                <div>
                  <h3 className="text-sm sm:text-base font-black text-[#1A2025] group-hover:text-[#00B14F] transition-colors leading-snug">
                    {car.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                    {car.subtitle}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-xs font-extrabold text-[#1A2025] group-hover:text-[#00B14F]">
                  <span>View {car.brand}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#00B14F] group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* =====================================================================
          SECTION 6: WHY CHOOSE MILITO TRUST SECTION
         ===================================================================== */}
      <section
        id="how-it-works"
        aria-label="Why Choose MILITO"
        className="py-6 sm:py-9 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto"
      >
        <div className="bg-white rounded-3xl border border-gray-200/90 p-5 sm:p-8 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 mb-5 border-b border-gray-100">
            <div>
              <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-widest text-[#00B14F] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>WHY CHOOSE MILITO</span>
              </span>
              <h2 className="text-lg sm:text-2xl font-black text-[#1A2025] tracking-tight mt-0.5">
                Nigeria's Trusted Standard for Gadgets & Automobiles
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
            {trustPillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.id}
                  className="flex flex-col items-start p-3.5 sm:p-4 rounded-2xl bg-[#F8FAFC] border border-gray-100"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#00B14F]/15 text-[#00B14F] flex items-center justify-center mb-3">
                    <Icon className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <h3 className="text-xs sm:text-sm font-black text-[#1A2025]">
                    {pillar.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-gray-600 mt-1 leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 7A: GENUINE CUSTOMER TESTIMONIALS
         ===================================================================== */}
      <PublicTestimonialsSection
        onExploreDevices={() => onNavigateShopCategory("All", "")}
        onStartSwap={onNavigateSwapDeals}
      />

      {/* =====================================================================
          SECTION 7B: HELP & FAQ SHORTCUT
         ===================================================================== */}
      <section
        id="faq"
        aria-label="Help and Frequently Asked Questions"
        className="py-8 sm:py-12 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto"
      >
        <div className="bg-white rounded-3xl border border-gray-200/90 p-5 sm:p-8 shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
            {/* Left Column: Help Desk & Quick Assistance Shortcuts */}
            <div className="lg:col-span-5 space-y-4">
              <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-extrabold uppercase tracking-widest text-[#00B14F]">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>HELP & FAQ SHORTCUT</span>
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-[#1A2025] tracking-tight">
                Need Quick Help or Order Support?
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Get fast answers on gadget purchases, phone trade-ins, EasyBuy weekly installments, vehicle deposits, and nationwide delivery.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5 pt-1">
                {onOpenTracker && (
                  <button
                    type="button"
                    onClick={onOpenTracker}
                    className="w-full p-3.5 rounded-2xl bg-[#1A2025] hover:bg-black text-white flex items-center justify-between gap-3 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Package className="w-4.5 h-4.5 text-[#00B14F]" />
                      <div className="text-left">
                        <span className="text-xs font-black block">Track My Order / Vehicle Deposit</span>
                        <span className="text-[10px] text-gray-400">Check live shipping & payment status</span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#00B14F] flex-shrink-0" />
                  </button>
                )}

                <a
                  href={`https://wa.me/${MILITO_WHATSAPP_CLEAN_NUMBER}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full p-3.5 rounded-2xl bg-[#00B14F]/10 hover:bg-[#00B14F]/20 border border-[#00B14F]/30 text-[#1A2025] flex items-center justify-between gap-3 transition"
                >
                  <div className="flex items-center gap-2.5">
                    <MessageSquare className="w-4.5 h-4.5 text-[#00B14F]" />
                    <div className="text-left">
                      <span className="text-xs font-black block">Chat with MILITO Support Desk</span>
                      <span className="text-[10px] text-gray-600">Direct WhatsApp assistance (Mon–Sat)</span>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#00B14F] flex-shrink-0" />
                </a>
              </div>
            </div>

            {/* Right Column: Top Accordion FAQs */}
            <div className="lg:col-span-7 space-y-2.5">
              {topFaqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="rounded-2xl border border-gray-200 bg-[#F8FAFC] overflow-hidden transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full text-left p-4 flex items-center justify-between gap-3 text-xs sm:text-sm font-extrabold text-[#1A2025] cursor-pointer"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#00B14F] flex-shrink-0 transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 pt-2 text-xs text-gray-600 leading-relaxed border-t border-gray-200/80 bg-white">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
