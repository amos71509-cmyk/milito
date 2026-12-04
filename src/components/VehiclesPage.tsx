import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import {
  Car,
  ArrowLeft,
  ShieldCheck,
  Search,
  FileCheck2,
  SlidersHorizontal,
  Wrench,
  Sparkles,
  CheckCircle2,
  Truck,
  X,
  RotateCcw,
  Star,
  Send,
  Copy,
  Check,
  ArrowRight,
  MapPin,
  Lock,
} from "lucide-react";
import { motion, useReducedMotion, AnimatePresence } from "motion/react";
import { Product, VehicleImportRequest } from "../types";
import ProductCard from "./ProductCard";
import CarsHeroCarousel from "./CarsHeroCarousel";
import {
  useCarsShowroom,
  resolveCarsHeroSlides,
  resolveFeaturedVehicles,
} from "../context/CarsShowroomContext";
import {
  NIGERIAN_DELIVERY_STATES,
  generateVehicleImportReference,
  saveVehicleImportRequest,
} from "../utils/vehicleImportUtils";
import { getWhatsAppOrderUrl } from "../utils/whatsapp";

interface VehiclesPageProps {
  vehicles: Product[];
  compareList: Product[];
  onToggleCompare: (product: Product) => void;
  onOpenDetails: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onBackToGadgets: () => void;
  onScrollToSection: (id: string) => void;
  onShareProduct?: (product: Product) => void;
}

export type VehicleTypeShortcut = "All" | "SUV" | "Sedan" | "Coupe" | "Pickup";

const VEHICLE_TYPE_SHORTCUTS: {
  id: VehicleTypeShortcut;
  label: string;
  subtitle: string;
}[] = [
  { id: "All", label: "All Cars", subtitle: "Full showroom" },
  { id: "SUV", label: "SUV", subtitle: "Luxury & family SUVs" },
  { id: "Sedan", label: "Sedan", subtitle: "Executive & daily sedans" },
  { id: "Coupe", label: "Coupe", subtitle: "Sport & 2-door coupes" },
  { id: "Pickup", label: "Pickup", subtitle: "4x4 trucks & pickups" },
];

/**
 * Classifies whether a vehicle matches one of the 5 Vehicle Type Shortcuts:
 * All Cars, SUV, Sedan, Coupe, or Pickup.
 */
export function matchesVehicleTypeShortcut(
  vehicle: Product,
  shortcut: VehicleTypeShortcut
): boolean {
  if (shortcut === "All") return true;

  const body = (vehicle.bodyType || "").toLowerCase();
  const name = (vehicle.name || "").toLowerCase();
  const series = (vehicle.series || "").toLowerCase();

  if (shortcut === "SUV") {
    return (
      body.includes("suv") ||
      body.includes("crossover") ||
      /\b(rx|gx|lx|nx|gle|glc|gls|g-class|g63|prado|land cruiser|highlander|rav4|cr-v|crv|pilot|santa fe|tucson|palisade|sorento|sportage|range rover|defender|discovery|cayenne|macan|x5|x6|x7|q7|q8|explorer|edge|murano|pathfinder|cx-5|cx-9)\b/i.test(
        `${name} ${series}`
      )
    );
  }

  if (shortcut === "Sedan") {
    return (
      body.includes("sedan") ||
      body.includes("saloon") ||
      /\b(camry|corolla|avalon|accord|civic|es350|es 350|is250|is350|ls460|ls500|c300|c-class|e350|e-class|s550|s-class|elantra|sonata|optima|k5|3 series|5 series|7 series|a4|a6|a8|altima|maxima|mazda6|mazda 6)\b/i.test(
        `${name} ${series}`
      )
    );
  }

  if (shortcut === "Coupe") {
    return (
      body.includes("coupe") ||
      body.includes("convertible") ||
      /\b(coupe|rc350|rc 350|lc500|mustang|camaro|challenger|911|4 series|8 series|c43 coupe|c63 coupe|e400 coupe|cla|cls)\b/i.test(
        `${name} ${series}`
      )
    );
  }

  if (shortcut === "Pickup") {
    return (
      body.includes("pickup") ||
      body.includes("truck") ||
      /\b(hilux|tacoma|tundra|ranger|f-150|f150|raptor|silverado|sierra|ram 1500|frontier|titan|amarok|l200|pickup|truck)\b/i.test(
        `${name} ${series}`
      )
    );
  }

  return false;
}

export default function VehiclesPage({
  vehicles,
  compareList,
  onToggleCompare,
  onOpenDetails,
  onQuickAdd,
  onBackToGadgets,
}: VehiclesPageProps) {
  const shouldReduceMotion = useReducedMotion();
  const { config: showroomConfig } = useCarsShowroom();

  const searchInputRef = useRef<HTMLInputElement>(null);
  const inventorySectionRef = useRef<HTMLElement>(null);
  const requestCarSectionRef = useRef<HTMLElement>(null);

  // Filter States with Session Storage Hydration
  const [vehicleSearch, setVehicleSearch] = useState<string>(() => {
    try {
      return sessionStorage.getItem("milito_vehicle_search") || "";
    } catch {
      return "";
    }
  });

  const [selectedMake, setSelectedMake] = useState<string>(() => {
    try {
      return sessionStorage.getItem("milito_vehicle_make") || "All";
    } catch {
      return "All";
    }
  });

  const [conditionFilter, setConditionFilter] = useState<string>(() => {
    try {
      return sessionStorage.getItem("milito_vehicle_condition") || "All";
    } catch {
      return "All";
    }
  });

  const [priceRangeFilter, setPriceRangeFilter] = useState<string>(() => {
    try {
      return sessionStorage.getItem("milito_vehicle_price") || "All";
    } catch {
      return "All";
    }
  });

  const [locationFilter, setLocationFilter] = useState<string>(() => {
    try {
      return sessionStorage.getItem("milito_vehicle_location") || "All";
    } catch {
      return "All";
    }
  });

  const [vehicleTypeShortcut, setVehicleTypeShortcut] =
    useState<VehicleTypeShortcut>(() => {
      try {
        const stored = sessionStorage.getItem("milito_vehicle_body_type");
        if (
          stored === "SUV" ||
          stored === "Sedan" ||
          stored === "Coupe" ||
          stored === "Pickup"
        ) {
          return stored;
        }
        return "All";
      } catch {
        return "All";
      }
    });

  const [priceSort, setPriceSort] = useState<
    "Default" | "LowToHigh" | "HighToLow" | "Newest"
  >(() => {
    try {
      return (
        (sessionStorage.getItem("milito_vehicle_sort") as any) || "Default"
      );
    } catch {
      return "Default";
    }
  });

  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  // Request a Car Form State (Connected to vehicle_import_requests)
  const [reqVehicleModel, setReqVehicleModel] = useState("");
  const [reqConditionPref, setReqConditionPref] = useState("Foreign Used (Tokunbo)");
  const [reqBudget, setReqBudget] = useState("");
  const [reqCustomerName, setReqCustomerName] = useState("");
  const [reqCustomerPhone, setReqCustomerPhone] = useState("");
  const [reqDeliveryState, setReqDeliveryState] = useState("Lagos");
  const [reqNotes, setReqNotes] = useState("");
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);
  const [submittedRequestRef, setSubmittedRequestRef] = useState<string | null>(
    null
  );
  const [copiedRef, setCopiedRef] = useState(false);

  // Persist filter state to session storage
  useEffect(() => {
    try {
      sessionStorage.setItem("milito_vehicle_search", vehicleSearch);
      sessionStorage.setItem("milito_vehicle_make", selectedMake);
      sessionStorage.setItem("milito_vehicle_condition", conditionFilter);
      sessionStorage.setItem("milito_vehicle_price", priceRangeFilter);
      sessionStorage.setItem("milito_vehicle_location", locationFilter);
      sessionStorage.setItem("milito_vehicle_body_type", vehicleTypeShortcut);
      sessionStorage.setItem("milito_vehicle_sort", priceSort);
    } catch {
      // ignore
    }
  }, [
    vehicleSearch,
    selectedMake,
    conditionFilter,
    priceRangeFilter,
    locationFilter,
    vehicleTypeShortcut,
    priceSort,
  ]);

  // 1. Resolve Dedicated Cars Hero Carousel Slides (max 5, separate from Featured Vehicles)
  const heroSlides = useMemo(() => {
    return resolveCarsHeroSlides(showroomConfig, vehicles);
  }, [showroomConfig, vehicles]);

  // 2. Resolve Featured Vehicles Collection (separate from Hero Carousel)
  const featuredVehicles = useMemo(() => {
    return resolveFeaturedVehicles(showroomConfig, vehicles);
  }, [showroomConfig, vehicles]);

  // Derive unique Makes/Brands from vehicles
  const availableMakes = useMemo(() => {
    const brandSet = new Set<string>();
    vehicles.forEach((v) => {
      if (v.brand && v.brand.trim()) {
        brandSet.add(v.brand.trim());
      }
    });
    const standardMakes = [
      "Toyota",
      "Lexus",
      "Mercedes-Benz",
      "Honda",
      "Hyundai",
      "Kia",
      "Ford",
      "Land Rover",
      "BMW",
      "Audi",
      "Nissan",
      "Mazda",
    ];
    const foundStandard = standardMakes.filter((m) => brandSet.has(m));
    const otherFound = Array.from(brandSet).filter(
      (m) => !standardMakes.includes(m)
    );
    return ["All", ...foundStandard, ...otherFound];
  }, [vehicles]);

  // Derive unique Locations from vehicles
  const availableLocations = useMemo(() => {
    const locSet = new Set<string>();
    vehicles.forEach((v) => {
      if (v.location && v.location.trim()) {
        locSet.add(v.location.trim());
      }
    });
    const standardLocs = [
      "Lagos",
      "Abuja",
      "Port Harcourt",
      "Ibadan",
      "Enugu",
      "Asaba",
      "Kano",
      "Kaduna",
    ];
    const foundStandard = standardLocs.filter((l) => locSet.has(l));
    const others = Array.from(locSet).filter((l) => !standardLocs.includes(l));
    return ["All", ...foundStandard, ...others];
  }, [vehicles]);

  // Vehicle counts per shortcut
  const shortcutCounts = useMemo(() => {
    const counts: Record<VehicleTypeShortcut, number> = {
      All: vehicles.length,
      SUV: 0,
      Sedan: 0,
      Coupe: 0,
      Pickup: 0,
    };
    vehicles.forEach((v) => {
      if (matchesVehicleTypeShortcut(v, "SUV")) counts.SUV += 1;
      if (matchesVehicleTypeShortcut(v, "Sedan")) counts.Sedan += 1;
      if (matchesVehicleTypeShortcut(v, "Coupe")) counts.Coupe += 1;
      if (matchesVehicleTypeShortcut(v, "Pickup")) counts.Pickup += 1;
    });
    return counts;
  }, [vehicles]);

  // Count active filters
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (vehicleSearch.trim()) count++;
    if (selectedMake !== "All") count++;
    if (conditionFilter !== "All") count++;
    if (priceRangeFilter !== "All") count++;
    if (locationFilter !== "All") count++;
    if (vehicleTypeShortcut !== "All") count++;
    if (priceSort !== "Default") count++;
    return count;
  }, [
    vehicleSearch,
    selectedMake,
    conditionFilter,
    priceRangeFilter,
    locationFilter,
    vehicleTypeShortcut,
    priceSort,
  ]);

  const handleResetFilters = useCallback(() => {
    setVehicleSearch("");
    setSelectedMake("All");
    setConditionFilter("All");
    setPriceRangeFilter("All");
    setLocationFilter("All");
    setVehicleTypeShortcut("All");
    setPriceSort("Default");
  }, []);

  // Filter & Search computation for Available Vehicles Inventory
  const filteredVehicles = useMemo(() => {
    return vehicles
      .filter((v) => {
        if (vehicleSearch.trim()) {
          const q = vehicleSearch.toLowerCase();
          const matchName = (v.name || "").toLowerCase().includes(q);
          const matchBrand = (v.brand || "").toLowerCase().includes(q);
          const matchDesc = (v.description || "").toLowerCase().includes(q);
          const matchYear = v.year ? String(v.year).includes(q) : false;
          const matchLoc = (v.location || "").toLowerCase().includes(q);
          const matchTrans = (v.transmission || "").toLowerCase().includes(q);
          const matchBody = (v.bodyType || "").toLowerCase().includes(q);
          const matchFuel = (v.fuelType || "").toLowerCase().includes(q);
          const matchDrive = (v.driveType || "").toLowerCase().includes(q);

          if (
            !matchName &&
            !matchBrand &&
            !matchDesc &&
            !matchYear &&
            !matchLoc &&
            !matchTrans &&
            !matchBody &&
            !matchFuel &&
            !matchDrive
          ) {
            return false;
          }
        }

        if (selectedMake !== "All" && v.brand !== selectedMake) {
          return false;
        }

        if (conditionFilter !== "All") {
          const cond = (v.condition || "").toLowerCase();
          if (
            conditionFilter === "Foreign Used" &&
            !cond.includes("foreign") &&
            !cond.includes("tokunbo")
          ) {
            return false;
          }
          if (
            conditionFilter === "Nigerian Used" &&
            !cond.includes("nigerian")
          ) {
            return false;
          }
          if (conditionFilter === "Brand New" && !cond.includes("brand new")) {
            return false;
          }
        }

        if (priceRangeFilter !== "All") {
          const p = v.price || 0;
          if (priceRangeFilter === "under-10m" && p >= 10000000) return false;
          if (
            priceRangeFilter === "10m-25m" &&
            (p < 10000000 || p > 25000000)
          )
            return false;
          if (
            priceRangeFilter === "25m-50m" &&
            (p < 25000000 || p > 50000000)
          )
            return false;
          if (
            priceRangeFilter === "50m-100m" &&
            (p < 50000000 || p > 100000000)
          )
            return false;
          if (priceRangeFilter === "above-100m" && p < 100000000) return false;
        }

        if (locationFilter !== "All" && v.location !== locationFilter) {
          return false;
        }

        if (
          vehicleTypeShortcut !== "All" &&
          !matchesVehicleTypeShortcut(v, vehicleTypeShortcut)
        ) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (priceSort === "LowToHigh") return (a.price || 0) - (b.price || 0);
        if (priceSort === "HighToLow") return (b.price || 0) - (a.price || 0);
        if (priceSort === "Newest") {
          const yearA = parseInt(String(a.year || "0"), 10) || 0;
          const yearB = parseInt(String(b.year || "0"), 10) || 0;
          return yearB - yearA;
        }
        if (a.featured && !b.featured) return -1;
        if (!a.featured && b.featured) return 1;
        return 0;
      });
  }, [
    vehicles,
    vehicleSearch,
    selectedMake,
    conditionFilter,
    priceRangeFilter,
    locationFilter,
    vehicleTypeShortcut,
    priceSort,
  ]);

  const scrollToInventorySection = () => {
    if (inventorySectionRef.current) {
      inventorySectionRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  const scrollToRequestCarSection = () => {
    if (requestCarSectionRef.current) {
      requestCarSectionRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  // Handle Custom "Request a Car" submission (saves directly to Firestore vehicle_import_requests)
  const handleRequestCarSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !reqVehicleModel.trim() ||
      !reqCustomerName.trim() ||
      !reqCustomerPhone.trim()
    ) {
      return;
    }

    setIsSubmittingRequest(true);
    try {
      const refNum = generateVehicleImportReference();
      const budgetNumber =
        parseInt(reqBudget.replace(/[^0-9]/g, ""), 10) || 0;

      const requestPayload: VehicleImportRequest = {
        id: refNum,
        referenceNumber: refNum,
        orderId: refNum,
        status: "Pending",
        customerName: reqCustomerName.trim(),
        customerPhone: reqCustomerPhone.trim(),
        deliveryState: reqDeliveryState,
        deliveryCity: reqDeliveryState,
        deliveryLocation: reqDeliveryState,
        message: `Custom Car Request: ${reqVehicleModel.trim()} (${reqConditionPref})${
          reqBudget ? ` • Budget: ₦${budgetNumber.toLocaleString()}` : ""
        }${reqNotes ? ` • Notes: ${reqNotes.trim()}` : ""}`,
        vehicleId: `custom_req_${Date.now()}`,
        vehicleName: reqVehicleModel.trim(),
        vehicleBrand: reqVehicleModel.trim().split(" ")[0] || "Custom Request",
        vehicleCondition: reqConditionPref,
        vehiclePrice: budgetNumber,
        vehicleImage: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await saveVehicleImportRequest(requestPayload);
      setSubmittedRequestRef(refNum);
    } catch (err) {
      console.warn("[VehiclesPage] Request a Car save error:", err);
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  return (
    <div className="bg-gray-50/60 min-h-screen pb-24 md:pb-20 animate-fadeIn text-[#0F172A]">
      {/* =====================================================================
          1. DEDICATED CARS HERO CAROUSEL
         ===================================================================== */}
      <CarsHeroCarousel
        slides={heroSlides}
        onOpenDetails={onOpenDetails}
        onScrollToInventory={scrollToInventorySection}
        onScrollToRequestCar={scrollToRequestCarSection}
      />

      {/* =====================================================================
          2. VEHICLE SEARCH AND FILTERS
         ===================================================================== */}
      <div
        id="vehicles-sticky-controls"
        className="sticky top-16 sm:top-20 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200/90 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)] transition-all duration-200 w-full"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-3.5">
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-gray-400 absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                id="vehicle-main-search-input"
                value={vehicleSearch}
                onChange={(e) => setVehicleSearch(e.target.value)}
                placeholder="Search cars by make, model, year or spec (e.g. Toyota Camry, Lexus RX 350, Mercedes-Benz)..."
                className="w-full bg-gray-50 hover:bg-gray-100/90 focus:bg-white border border-gray-250 focus:border-[#00B14F] focus:ring-2 focus:ring-[#00B14F]/20 pl-9 sm:pl-11 pr-9 py-2.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-medium text-[#0F172A] placeholder-gray-400 focus:outline-none transition-all shadow-2xs"
              />
              {vehicleSearch && (
                <button
                  type="button"
                  id="vehicle-clear-search-btn"
                  onClick={() => setVehicleSearch("")}
                  className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-black rounded-full hover:bg-gray-200 transition cursor-pointer"
                  title="Clear Search"
                >
                  <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              )}
            </div>

            {/* Desktop Filter Dropdowns */}
            <div className="hidden lg:flex items-center gap-1.5">
              {/* Make */}
              <div className="relative">
                <select
                  id="vehicle-sticky-make-select"
                  value={selectedMake}
                  onChange={(e) => setSelectedMake(e.target.value)}
                  className={`text-xs font-bold py-2.5 px-3 rounded-xl sm:rounded-2xl border transition-all cursor-pointer focus:outline-none pr-8 appearance-none shadow-2xs ${
                    selectedMake !== "All"
                      ? "bg-[#00B14F] text-white border-[#00B14F] shadow-sm"
                      : "bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-250 hover:border-gray-300"
                  }`}
                >
                  <option value="All" className="bg-white text-gray-900">
                    Make: All
                  </option>
                  {availableMakes
                    .filter((m) => m !== "All")
                    .map((make) => (
                      <option
                        key={make}
                        value={make}
                        className="bg-white text-gray-900"
                      >
                        {make}
                      </option>
                    ))}
                </select>
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  <span
                    className={`text-[10px] font-black ${
                      selectedMake !== "All" ? "text-white" : "text-gray-500"
                    }`}
                  >
                    ▼
                  </span>
                </div>
              </div>

              {/* Price Range */}
              <div className="relative">
                <select
                  id="vehicle-sticky-price-select"
                  value={priceRangeFilter}
                  onChange={(e) => setPriceRangeFilter(e.target.value)}
                  className={`text-xs font-bold py-2.5 px-3 rounded-xl sm:rounded-2xl border transition-all cursor-pointer focus:outline-none pr-8 appearance-none shadow-2xs ${
                    priceRangeFilter !== "All"
                      ? "bg-[#00B14F] text-white border-[#00B14F] shadow-sm"
                      : "bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-250 hover:border-gray-300"
                  }`}
                >
                  <option value="All" className="bg-white text-gray-900">
                    Price: All
                  </option>
                  <option value="under-10m" className="bg-white text-gray-900">
                    Under ₦10M
                  </option>
                  <option value="10m-25m" className="bg-white text-gray-900">
                    ₦10M - ₦25M
                  </option>
                  <option value="25m-50m" className="bg-white text-gray-900">
                    ₦25M - ₦50M
                  </option>
                  <option value="50m-100m" className="bg-white text-gray-900">
                    ₦50M - ₦100M
                  </option>
                  <option value="above-100m" className="bg-white text-gray-900">
                    Above ₦100M
                  </option>
                </select>
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  <span
                    className={`text-[10px] font-black ${
                      priceRangeFilter !== "All"
                        ? "text-white"
                        : "text-gray-500"
                    }`}
                  >
                    ▼
                  </span>
                </div>
              </div>

              {/* Condition */}
              <div className="relative">
                <select
                  id="vehicle-sticky-condition-select"
                  value={conditionFilter}
                  onChange={(e) => setConditionFilter(e.target.value)}
                  className={`text-xs font-bold py-2.5 px-3 rounded-xl sm:rounded-2xl border transition-all cursor-pointer focus:outline-none pr-8 appearance-none shadow-2xs ${
                    conditionFilter !== "All"
                      ? "bg-[#00B14F] text-white border-[#00B14F] shadow-sm"
                      : "bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-250 hover:border-gray-300"
                  }`}
                >
                  <option value="All" className="bg-white text-gray-900">
                    Condition: All
                  </option>
                  <option
                    value="Foreign Used"
                    className="bg-white text-gray-900"
                  >
                    Foreign Used (Tokunbo)
                  </option>
                  <option
                    value="Nigerian Used"
                    className="bg-white text-gray-900"
                  >
                    Nigerian Used
                  </option>
                  <option value="Brand New" className="bg-white text-gray-900">
                    Brand New
                  </option>
                </select>
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  <span
                    className={`text-[10px] font-black ${
                      conditionFilter !== "All" ? "text-white" : "text-gray-500"
                    }`}
                  >
                    ▼
                  </span>
                </div>
              </div>

              {/* Location */}
              <div className="relative">
                <select
                  id="vehicle-sticky-location-select"
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  className={`text-xs font-bold py-2.5 px-3 rounded-xl sm:rounded-2xl border transition-all cursor-pointer focus:outline-none pr-8 appearance-none shadow-2xs ${
                    locationFilter !== "All"
                      ? "bg-[#00B14F] text-white border-[#00B14F] shadow-sm"
                      : "bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-250 hover:border-gray-300"
                  }`}
                >
                  <option value="All" className="bg-white text-gray-900">
                    Location: All
                  </option>
                  {availableLocations
                    .filter((l) => l !== "All")
                    .map((loc) => (
                      <option
                        key={loc}
                        value={loc}
                        className="bg-white text-gray-900"
                      >
                        {loc}
                      </option>
                    ))}
                </select>
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  <span
                    className={`text-[10px] font-black ${
                      locationFilter !== "All" ? "text-white" : "text-gray-500"
                    }`}
                  >
                    ▼
                  </span>
                </div>
              </div>

              {/* Sort */}
              <div className="relative">
                <select
                  id="vehicle-sticky-sort-select"
                  value={priceSort}
                  onChange={(e) => setPriceSort(e.target.value as any)}
                  className={`text-xs font-bold py-2.5 px-3 rounded-xl sm:rounded-2xl border transition-all cursor-pointer focus:outline-none pr-8 appearance-none shadow-2xs ${
                    priceSort !== "Default"
                      ? "bg-[#111827] text-white border-[#111827]"
                      : "bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-250 hover:border-gray-300"
                  }`}
                >
                  <option value="Default" className="bg-white text-gray-900">
                    Sort: Featured
                  </option>
                  <option value="LowToHigh" className="bg-white text-gray-900">
                    Price: Low to High
                  </option>
                  <option value="HighToLow" className="bg-white text-gray-900">
                    Price: High to Low
                  </option>
                  <option value="Newest" className="bg-white text-gray-900">
                    Year: Newest First
                  </option>
                </select>
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  <span
                    className={`text-[10px] font-black ${
                      priceSort !== "Default" ? "text-white" : "text-gray-500"
                    }`}
                  >
                    ▼
                  </span>
                </div>
              </div>
            </div>

            {/* Mobile Filter Button */}
            <button
              type="button"
              id="vehicle-mobile-filter-btn"
              onClick={() => setIsMobileFiltersOpen(true)}
              className={`lg:hidden flex items-center gap-1.5 py-2.5 px-3.5 rounded-xl sm:rounded-2xl border text-xs font-bold transition-all shrink-0 cursor-pointer shadow-2xs ${
                activeFiltersCount > 0
                  ? "bg-[#00B14F] text-black border-[#00B14F]"
                  : "bg-gray-50 hover:bg-gray-100 text-gray-800 border-gray-250"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
              {activeFiltersCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-black text-white text-[10px] font-black flex items-center justify-center ml-0.5">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            {activeFiltersCount > 0 && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold text-gray-500 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition cursor-pointer"
                title="Reset all filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* =====================================================================
          3. VEHICLE TYPE SHORTCUTS: All Cars, SUV, Sedan, Coupe and Pickup
         ===================================================================== */}
      <section
        aria-label="Vehicle Type Shortcuts"
        className="pt-6 sm:pt-8 pb-2 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm sm:text-base font-black text-gray-900 uppercase tracking-wider">
            Browse by Vehicle Type
          </h2>
          {vehicleTypeShortcut !== "All" && (
            <button
              type="button"
              onClick={() => setVehicleTypeShortcut("All")}
              className="text-xs font-bold text-[#00B14F] hover:underline cursor-pointer"
            >
              Show All Cars
            </button>
          )}
        </div>

        <div className="grid grid-cols-5 gap-2 sm:gap-3.5">
          {VEHICLE_TYPE_SHORTCUTS.map((item) => {
            const isSelected = vehicleTypeShortcut === item.id;
            const count = shortcutCounts[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setVehicleTypeShortcut(item.id);
                }}
                className={`group rounded-2xl p-2.5 sm:p-4 border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? "bg-[#111827] text-white border-[#111827] shadow-md"
                    : "bg-white hover:bg-gray-50 text-gray-900 border-gray-200 hover:border-[#00B14F]/60 shadow-2xs"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`w-7 h-7 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center transition-colors ${
                      isSelected
                        ? "bg-[#00B14F] text-black"
                        : "bg-emerald-50 text-[#00B14F] group-hover:bg-[#00B14F]/15"
                    }`}
                  >
                    <Car className="w-4 h-4 sm:w-5 sm:h-5" />
                  </span>
                  <span
                    className={`text-[10px] sm:text-xs font-extrabold px-1.5 sm:px-2 py-0.5 rounded-full ${
                      isSelected
                        ? "bg-white/15 text-[#00B14F]"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {count}
                  </span>
                </div>

                <div className="mt-2 sm:mt-3">
                  <span className="block text-xs sm:text-base font-black tracking-tight truncate">
                    {item.label}
                  </span>
                  <span
                    className={`hidden sm:block text-[11px] mt-0.5 truncate ${
                      isSelected ? "text-gray-300" : "text-gray-500"
                    }`}
                  >
                    {item.subtitle}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          4. FEATURED VEHICLES (Separate from the Hero Carousel)
         ===================================================================== */}
      {featuredVehicles.length > 0 && activeFiltersCount === 0 && (
        <section
          aria-label="Featured Vehicles"
          className="pt-6 sm:pt-10 pb-2 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          <div className="flex items-center justify-between gap-3 mb-4 sm:mb-6">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-[#00B14F] mb-1">
                <Star className="w-3.5 h-3.5 fill-[#00B14F]" />
                <span>SHOWROOM SELECTION</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                Featured Vehicles
              </h2>
            </div>

            <button
              type="button"
              onClick={scrollToInventorySection}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-extrabold text-[#00B14F] hover:underline cursor-pointer"
            >
              <span>View all inventory</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5 items-start">
            {featuredVehicles.slice(0, 4).map((vehicle) => (
              <ProductCard
                key={`featured_${vehicle.id}`}
                product={vehicle}
                isComparing={compareList.some((p) => p.id === vehicle.id)}
                onToggleCompare={onToggleCompare}
                onOpenDetails={onOpenDetails}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        </section>
      )}

      {/* =====================================================================
          5. AVAILABLE VEHICLES INVENTORY
         ===================================================================== */}
      <section
        ref={inventorySectionRef}
        className="py-8 sm:py-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        id="vehicles-catalog"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-gray-200">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2.5">
              <span>
                {vehicleTypeShortcut === "All"
                  ? "Available Vehicles Inventory"
                  : `Available ${vehicleTypeShortcut} Vehicles`}
              </span>
              <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#00B14F]/15 text-[#00B14F] border border-[#00B14F]/30">
                {filteredVehicles.length} Available
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Showing {filteredVehicles.length} of {vehicles.length} verified
              automobiles in our Nigerian showroom catalogue.
            </p>
          </div>

          {activeFiltersCount > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 font-medium">
                Active filters ({activeFiltersCount}):
              </span>
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-bold text-[#00B14F] hover:underline cursor-pointer"
              >
                Clear all filters
              </button>
            </div>
          )}
        </div>

        {filteredVehicles.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 sm:p-14 border border-gray-200 text-center shadow-xs max-w-2xl mx-auto">
            <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-emerald-200 text-[#00B14F]">
              <Car className="w-8 h-8 stroke-[1.5]" />
            </div>
            <h3 className="text-lg font-black text-gray-900">
              No matching vehicles found
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 mt-2 leading-relaxed">
              We couldn't find vehicles matching your current filter criteria.
              You can reset your filters or submit a custom request below and
              our automotive team will source your exact car.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold transition cursor-pointer"
              >
                Reset Search Filters
              </button>
              <button
                type="button"
                onClick={scrollToRequestCarSection}
                className="px-6 py-2.5 rounded-xl bg-[#00B14F] hover:bg-[#009643] text-black text-xs font-black uppercase tracking-wider transition cursor-pointer shadow-md"
              >
                Request a Car
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5 items-start">
            {filteredVehicles.map((vehicle) => (
              <ProductCard
                key={vehicle.id}
                product={vehicle}
                isComparing={compareList.some((p) => p.id === vehicle.id)}
                onToggleCompare={onToggleCompare}
                onOpenDetails={onOpenDetails}
                onQuickAdd={onQuickAdd}
              />
            ))}
          </div>
        )}
      </section>

      {/* =====================================================================
          6. REQUEST A CAR SECTION (Custom Car Request + Customs Clearing Estimator)
         ===================================================================== */}
      <section
        ref={requestCarSectionRef}
        id="request-a-car"
        aria-label="Request a Car"
        className="py-12 sm:py-16 bg-[#0C1117] text-white border-y border-gray-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-5 space-y-5">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#00B14F]/15 border border-[#00B14F]/35 text-[#00B14F] text-xs font-extrabold uppercase tracking-widest">
                <Car className="w-4 h-4" />
                <span>REQUEST A CAR</span>
              </span>

              <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white leading-tight">
                Looking for a Specific Make, Trim or Year?
              </h2>

              <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
                Tell us the exact vehicle you want. Our automobile sourcing and
                customs clearing team will locate a clean-title match, share the
                inspection report and full landed cost breakdown, and generate
                your tracking reference immediately.
              </p>

              <div className="space-y-3 pt-1 text-xs sm:text-sm text-gray-200">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#00B14F] shrink-0 mt-0.5" />
                  <span>
                    Direct access to clean Foreign Used (Tokunbo) and verified
                    executive local units.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#00B14F] shrink-0 mt-0.5" />
                  <span>
                    Complete VIN history check, live walkaround video, and
                    computer diagnostic scan before you commit.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#00B14F] shrink-0 mt-0.5" />
                  <span>
                    Genuine Nigeria Customs duty papers and door-to-door
                    interstate delivery.
                  </span>
                </div>
              </div>
            </div>

            {/* Right Interactive Request Form Card */}
            <div className="lg:col-span-7">
              <div className="bg-[#141C25] border border-white/10 rounded-3xl p-5 sm:p-8 shadow-2xl">
                {submittedRequestRef ? (
                  <div className="text-center py-6 space-y-5">
                    <div className="w-14 h-14 rounded-full bg-[#00B14F]/20 border border-[#00B14F]/40 text-[#00B14F] flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xl font-black text-white">
                        Car Request Received!
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-300 max-w-md mx-auto">
                        Your custom vehicle inquiry has been logged in our
                        showroom system. Save your reference number below to
                        track status updates.
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-black/50 border border-[#00B14F]/40">
                      <span className="text-xs text-gray-400">Reference:</span>
                      <span className="text-sm sm:text-base font-mono font-black text-[#00B14F]">
                        {submittedRequestRef}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (navigator.clipboard) {
                            navigator.clipboard.writeText(submittedRequestRef);
                            setCopiedRef(true);
                            setTimeout(() => setCopiedRef(false), 2000);
                          }
                        }}
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs cursor-pointer"
                        title="Copy reference"
                      >
                        {copiedRef ? (
                          <Check className="w-3.5 h-3.5 text-[#00B14F]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                      <a
                        href={getWhatsAppOrderUrl(
                          `Hello MILITO AUTOMOBILES 👋\n\nI just submitted a Request a Car inquiry:\n- Reference: ${submittedRequestRef}\n- Requested Car: ${reqVehicleModel}\n- Condition: ${reqConditionPref}\n- Budget: ${
                            reqBudget || "Flexible"
                          }\n- Location: ${reqDeliveryState}\n- Name: ${reqCustomerName} (${reqCustomerPhone})\n\nPlease share available options and inspection details.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#00B14F] hover:bg-[#00c859] text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg"
                      >
                        <span>Continue on WhatsApp</span>
                        <ArrowRight className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setSubmittedRequestRef(null);
                          setReqVehicleModel("");
                          setReqBudget("");
                          setReqNotes("");
                        }}
                        className="w-full sm:w-auto px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold cursor-pointer"
                      >
                        Submit Another Request
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleRequestCarSubmit} className="space-y-4">
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <h3 className="text-base sm:text-lg font-black text-white">
                        Submit a Custom Car Request
                      </h3>
                      <span className="text-[11px] font-bold text-[#00B14F]">
                        Direct Showroom Desk
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-gray-300 mb-1">
                          Vehicle Make, Model &amp; Year *
                        </label>
                        <input
                          type="text"
                          required
                          value={reqVehicleModel}
                          onChange={(e) => setReqVehicleModel(e.target.value)}
                          placeholder="e.g. 2021 Toyota Camry XSE or 2020 Mercedes-Benz GLE 350"
                          className="w-full bg-[#0C1117] border border-gray-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-gray-500 focus:border-[#00B14F] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-300 mb-1">
                          Preferred Condition
                        </label>
                        <select
                          value={reqConditionPref}
                          onChange={(e) => setReqConditionPref(e.target.value)}
                          className="w-full bg-[#0C1117] border border-gray-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-[#00B14F] focus:outline-none"
                        >
                          <option value="Foreign Used (Tokunbo)">
                            Foreign Used (Tokunbo)
                          </option>
                          <option value="Brand New">Brand New</option>
                          <option value="Nigerian Used">Nigerian Used</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-300 mb-1">
                          Target Budget (₦) - Optional
                        </label>
                        <input
                          type="text"
                          value={reqBudget}
                          onChange={(e) => setReqBudget(e.target.value)}
                          placeholder="e.g. 28,000,000"
                          className="w-full bg-[#0C1117] border border-gray-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-gray-500 focus:border-[#00B14F] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-300 mb-1">
                          Your Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={reqCustomerName}
                          onChange={(e) => setReqCustomerName(e.target.value)}
                          placeholder="e.g. Tunde Adeyemi"
                          className="w-full bg-[#0C1117] border border-gray-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-gray-500 focus:border-[#00B14F] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-300 mb-1">
                          Phone / WhatsApp Number *
                        </label>
                        <input
                          type="tel"
                          required
                          value={reqCustomerPhone}
                          onChange={(e) => setReqCustomerPhone(e.target.value)}
                          placeholder="e.g. 0803 000 0000"
                          className="w-full bg-[#0C1117] border border-gray-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-gray-500 focus:border-[#00B14F] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-300 mb-1">
                          Delivery State
                        </label>
                        <select
                          value={reqDeliveryState}
                          onChange={(e) => setReqDeliveryState(e.target.value)}
                          className="w-full bg-[#0C1117] border border-gray-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-[#00B14F] focus:outline-none"
                        >
                          {NIGERIAN_DELIVERY_STATES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-300 mb-1">
                          Color / Trim / Notes (Optional)
                        </label>
                        <input
                          type="text"
                          value={reqNotes}
                          onChange={(e) => setReqNotes(e.target.value)}
                          placeholder="e.g. Panoramic roof, black interior"
                          className="w-full bg-[#0C1117] border border-gray-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-gray-500 focus:border-[#00B14F] focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingRequest}
                      className="w-full py-3.5 px-6 rounded-2xl bg-[#00B14F] hover:bg-[#00c859] text-black font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#00B14F]/25 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-4 h-4" />
                      <span>
                        {isSubmittingRequest
                          ? "Submitting Car Request..."
                          : "Submit Car Request"}
                      </span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          7. WHY CHOOSE MILITO SECTION
         ===================================================================== */}
      <section
        id="why-choose-milito-cars"
        aria-label="Why Choose MILITO"
        className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs uppercase font-extrabold tracking-widest text-[#00B14F] bg-[#00B14F]/10 px-3.5 py-1.5 rounded-full inline-block mb-2.5 border border-[#00B14F]/20">
            THE MILITO STANDARD
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
            Why Choose MILITO for Your Next Automobile
          </h2>
          <p className="text-gray-600 mt-2 text-xs sm:text-sm">
            Every vehicle in our showroom undergoes strict mechanical,
            diagnostic, and customs verification before delivery.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-[#00B14F] flex items-center justify-center border border-emerald-200">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <h3 className="text-sm sm:text-base font-black text-gray-900">
              Verified Customs &amp; Title
            </h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Full Nigeria Customs Service duty payment verification, clean VIN
              history, and authentic ownership documentation with every car.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-[#00B14F] flex items-center justify-center border border-emerald-200">
              <Wrench className="w-5 h-5" />
            </div>
            <h3 className="text-sm sm:text-base font-black text-gray-900">
              35-Point Diagnostic Inspection
            </h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Engine, transmission, suspension, OBD-II computer diagnostics, and
              chassis integrity are thoroughly inspected prior to listing.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-[#00B14F] flex items-center justify-center border border-emerald-200">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="text-sm sm:text-base font-black text-gray-900">
              Transparent Pricing &amp; Ordering
            </h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Clear showroom pricing, structured deposit and balance breakdown,
              verified bank transfer receipts, and live order tracking.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-xs space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-[#00B14F] flex items-center justify-center border border-emerald-200">
              <Truck className="w-5 h-5" />
            </div>
            <h3 className="text-sm sm:text-base font-black text-gray-900">
              Nationwide Insured Delivery
            </h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Inspect and pick up at our Lagos showroom or receive secured
              door-to-door delivery across Abuja, Port Harcourt, and all 36
              states.
            </p>
          </div>
        </div>

        {/* Return to Home Link */}
        <div className="mt-12 text-center">
          <button
            type="button"
            onClick={onBackToGadgets}
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-[#111827] hover:bg-black text-white text-xs font-black uppercase tracking-wider transition-all shadow-md cursor-pointer group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span>Back to MILITO Home</span>
          </button>
        </div>
      </section>

      {/* MOBILE FILTER BOTTOM SHEET / MODAL */}
      <AnimatePresence>
        {isMobileFiltersOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={
                shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 50 }
              }
              animate={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? {} : { opacity: 0, y: 50 }}
              transition={{ duration: 0.25 }}
              className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-lg max-h-[85vh] overflow-y-auto flex flex-col border border-gray-200 shadow-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-150">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#00B14F]" />
                  <h3 className="text-sm font-black text-gray-900">
                    Automotive Filters
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileFiltersOpen(false)}
                  className="p-1 text-gray-400 hover:text-black rounded-full hover:bg-gray-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Vehicle Type */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Vehicle Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {VEHICLE_TYPE_SHORTCUTS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setVehicleTypeShortcut(t.id)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold text-center transition ${
                        vehicleTypeShortcut === t.id
                          ? "bg-[#00B14F] text-black"
                          : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Make selector */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Make / Brand
                </label>
                <select
                  value={selectedMake}
                  onChange={(e) => setSelectedMake(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-medium text-gray-900 focus:outline-none focus:border-[#00B14F]"
                >
                  <option value="All">All Makes</option>
                  {availableMakes
                    .filter((m) => m !== "All")
                    .map((make) => (
                      <option key={make} value={make}>
                        {make}
                      </option>
                    ))}
                </select>
              </div>

              {/* Condition selector */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Condition
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {["All", "Foreign Used", "Nigerian Used", "Brand New"].map(
                    (cond) => (
                      <button
                        key={cond}
                        type="button"
                        onClick={() => setConditionFilter(cond)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold text-center transition ${
                          conditionFilter === cond
                            ? "bg-[#00B14F] text-black"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {cond}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Price range selector */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Price Range
                </label>
                <select
                  value={priceRangeFilter}
                  onChange={(e) => setPriceRangeFilter(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-medium text-gray-900 focus:outline-none focus:border-[#00B14F]"
                >
                  <option value="All">All Prices</option>
                  <option value="under-10m">Under ₦10M</option>
                  <option value="10m-25m">₦10M - ₦25M</option>
                  <option value="25m-50m">₦25M - ₦50M</option>
                  <option value="50m-100m">₦50M - ₦100M</option>
                  <option value="above-100m">Above ₦100M</option>
                </select>
              </div>

              {/* Location selector */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Location
                </label>
                <select
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-medium text-gray-900 focus:outline-none focus:border-[#00B14F]"
                >
                  <option value="All">All Locations</option>
                  {availableLocations
                    .filter((l) => l !== "All")
                    .map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                </select>
              </div>

              {/* Sort by */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Sort Order
                </label>
                <select
                  value={priceSort}
                  onChange={(e) => setPriceSort(e.target.value as any)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-medium text-gray-900 focus:outline-none focus:border-[#00B14F]"
                >
                  <option value="Default">Featured First</option>
                  <option value="LowToHigh">Price: Low to High</option>
                  <option value="HighToLow">Price: High to Low</option>
                  <option value="Newest">Year: Newest First</option>
                </select>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-gray-150 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-4 py-2.5 rounded-xl border border-gray-250 text-gray-700 text-xs font-bold hover:bg-gray-50"
                >
                  Reset All
                </button>
                <button
                  type="button"
                  onClick={() => setIsMobileFiltersOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-[#00B14F] text-black text-xs font-black uppercase tracking-wider hover:bg-[#009643]"
                >
                  Apply Filters ({filteredVehicles.length})
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
