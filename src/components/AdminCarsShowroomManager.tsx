import React, { useState, useMemo, useEffect } from "react";
import {
  Car,
  Plus,
  Trash2,
  MoveUp,
  MoveDown,
  Eye,
  EyeOff,
  Save,
  CheckCircle2,
  Sparkles,
  Search,
  Star,
  Edit3,
  Check,
  X,
  Image as ImageIcon,
  AlertCircle,
} from "lucide-react";
import {
  Product,
  extractProductOriginalImages,
  resolveImageUrl,
} from "../types";
import {
  useCarsShowroom,
  CarsHeroSlideConfig,
  MAX_CARS_HERO_SLIDES,
  buildDefaultVehicleSlideCopy,
  resolveCarsHeroSlides,
  resolveFeaturedVehicles,
} from "../context/CarsShowroomContext";

interface AdminCarsShowroomManagerProps {
  products: Product[];
}

const nairaFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const formatNaira = (amount: number) =>
  nairaFormatter.format(Number(amount) || 0);

export default function AdminCarsShowroomManager({
  products,
}: AdminCarsShowroomManagerProps) {
  const { config, saveHeroSlides, saveFeaturedVehicles } = useCarsShowroom();

  const vehicleProducts = useMemo(() => {
    return products.filter((p) => p.productType === "vehicle");
  }, [products]);

  const vehicleMap = useMemo(() => {
    const map = new Map<string, Product>();
    vehicleProducts.forEach((v) => map.set(v.id, v));
    return map;
  }, [vehicleProducts]);

  // Local editable state for Hero Carousel Slides (initialized from config or derived initial slides)
  const [draftSlides, setDraftSlides] = useState<CarsHeroSlideConfig[]>(() => {
    if (config.isHeroCustomConfigured) {
      return config.heroSlides;
    }
    return resolveCarsHeroSlides(config, vehicleProducts).map((r) => r.slide);
  });

  // Local editable state for Featured Vehicles (separate from Hero Carousel)
  const [draftFeaturedIds, setDraftFeaturedIds] = useState<string[]>(() => {
    if (config.isFeaturedCustomConfigured) {
      return config.featuredVehicleIds;
    }
    return resolveFeaturedVehicles(config, vehicleProducts).map((v) => v.id);
  });
  const [draftFeaturedPublished, setDraftFeaturedPublished] = useState<boolean>(
    config.featuredPublished
  );

  // Sync when remote config updates
  useEffect(() => {
    if (config.isHeroCustomConfigured) {
      setDraftSlides(config.heroSlides);
    } else if (draftSlides.length === 0 && vehicleProducts.length > 0) {
      setDraftSlides(
        resolveCarsHeroSlides(config, vehicleProducts).map((r) => r.slide)
      );
    }
  }, [config.heroSlides, config.isHeroCustomConfigured, vehicleProducts.length]);

  useEffect(() => {
    if (config.isFeaturedCustomConfigured) {
      setDraftFeaturedIds(config.featuredVehicleIds);
      setDraftFeaturedPublished(config.featuredPublished);
    }
  }, [
    config.featuredVehicleIds,
    config.featuredPublished,
    config.isFeaturedCustomConfigured,
  ]);

  const [activeSubTab, setActiveSubTab] = useState<"hero" | "featured">("hero");
  const [searchVehicleQuery, setSearchVehicleQuery] = useState("");
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Filtered vehicles for adding to Hero Carousel or Featured Vehicles
  const filteredInventoryVehicles = useMemo(() => {
    if (!searchVehicleQuery.trim()) return vehicleProducts;
    const q = searchVehicleQuery.toLowerCase();
    return vehicleProducts.filter(
      (v) =>
        (v.name || "").toLowerCase().includes(q) ||
        (v.brand || "").toLowerCase().includes(q) ||
        String(v.year || "").includes(q) ||
        (v.condition || "").toLowerCase().includes(q)
    );
  }, [vehicleProducts, searchVehicleQuery]);

  // Add a vehicle from inventory as a Hero Carousel Slide (max 5)
  const handleAddVehicleToHero = async (vehicle: Product) => {
    if (draftSlides.length >= MAX_CARS_HERO_SLIDES) {
      showToast(`Maximum of ${MAX_CARS_HERO_SLIDES} hero slides allowed.`);
      return;
    }
    if (draftSlides.some((s) => s.vehicleId === vehicle.id)) {
      showToast(`${vehicle.name} is already in the Hero Carousel.`);
      return;
    }

    const imgs = extractProductOriginalImages(vehicle);
    const defaults = buildDefaultVehicleSlideCopy(vehicle);

    const newSlide: CarsHeroSlideConfig = {
      id: `hero_slide_${vehicle.id}_${Date.now()}`,
      vehicleId: vehicle.id,
      headline: defaults.headline,
      supportingText: defaults.supportingText,
      ctaText: "Explore This Car",
      selectedImageUrl: imgs[0] || vehicle.image || "",
      published: true,
      order: draftSlides.length,
      updatedAt: new Date().toISOString(),
    };

    const next = [...draftSlides, newSlide];
    setDraftSlides(next);
    setEditingSlideId(newSlide.id);
    setIsSaving(true);
    await saveHeroSlides(next);
    setIsSaving(false);
    showToast(`Added "${defaults.headline}" to Cars Hero Carousel.`);
  };

  const handleRemoveHeroSlide = async (slideId: string) => {
    const next = draftSlides
      .filter((s) => s.id !== slideId)
      .map((s, idx) => ({ ...s, order: idx }));
    setDraftSlides(next);
    if (editingSlideId === slideId) setEditingSlideId(null);
    setIsSaving(true);
    await saveHeroSlides(next);
    setIsSaving(false);
    showToast("Removed slide from Cars Hero Carousel.");
  };

  const handleToggleSlidePublished = async (slideId: string) => {
    const next = draftSlides.map((s) =>
      s.id === slideId ? { ...s, published: !s.published } : s
    );
    setDraftSlides(next);
    setIsSaving(true);
    await saveHeroSlides(next);
    setIsSaving(false);
    showToast("Updated slide visibility.");
  };

  const handleMoveSlide = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= draftSlides.length) return;
    const copy = [...draftSlides];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);
    const reordered = copy.map((s, idx) => ({ ...s, order: idx }));
    setDraftSlides(reordered);
    setIsSaving(true);
    await saveHeroSlides(reordered);
    setIsSaving(false);
    showToast("Updated hero slide display order.");
  };

  const handleUpdateSlideField = (
    slideId: string,
    field: keyof CarsHeroSlideConfig,
    value: any
  ) => {
    setDraftSlides((prev) =>
      prev.map((s) => (s.id === slideId ? { ...s, [field]: value } : s))
    );
  };

  const handleSaveAllHeroSlides = async () => {
    setIsSaving(true);
    await saveHeroSlides(draftSlides);
    setIsSaving(false);
    setEditingSlideId(null);
    showToast("Cars Hero Carousel slides saved and published!");
  };

  // Featured Vehicles Management Handlers
  const handleToggleVehicleInFeatured = async (vehicleId: string) => {
    const exists = draftFeaturedIds.includes(vehicleId);
    const nextIds = exists
      ? draftFeaturedIds.filter((id) => id !== vehicleId)
      : [...draftFeaturedIds, vehicleId];
    setDraftFeaturedIds(nextIds);
    setIsSaving(true);
    await saveFeaturedVehicles(nextIds, draftFeaturedPublished);
    setIsSaving(false);
    showToast(
      exists
        ? "Removed vehicle from Featured Vehicles."
        : "Added vehicle to Featured Vehicles."
    );
  };

  const handleMoveFeaturedVehicle = async (
    index: number,
    direction: "up" | "down"
  ) => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= draftFeaturedIds.length) return;
    const copy = [...draftFeaturedIds];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);
    setDraftFeaturedIds(copy);
    setIsSaving(true);
    await saveFeaturedVehicles(copy, draftFeaturedPublished);
    setIsSaving(false);
    showToast("Updated Featured Vehicles display order.");
  };

  const handleToggleFeaturedSectionPublished = async (published: boolean) => {
    setDraftFeaturedPublished(published);
    setIsSaving(true);
    await saveFeaturedVehicles(draftFeaturedIds, published);
    setIsSaving(false);
    showToast(
      published
        ? "Featured Vehicles section published."
        : "Featured Vehicles section hidden."
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#111827] border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#00B14F]/15 border border-[#00B14F]/30 flex items-center justify-center text-[#00B14F]">
              <Car className="w-4 h-4" />
            </div>
            <h3 className="text-base sm:text-lg font-black text-white">
              Cars Showroom Hero Carousel &amp; Featured Vehicles
            </h3>
          </div>
          <p className="text-xs text-gray-400 max-w-2xl">
            Select genuine vehicles from your inventory for the top Cars Hero Carousel (up to {MAX_CARS_HERO_SLIDES} slides) and manage the separate Featured Vehicles collection below it.
          </p>
        </div>

        {/* Sub-tab switcher: Hero Carousel vs Featured Vehicles */}
        <div className="flex items-center bg-gray-900 p-1 rounded-xl border border-gray-800 shrink-0">
          <button
            type="button"
            onClick={() => setActiveSubTab("hero")}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === "hero"
                ? "bg-[#00B14F] text-black shadow-xs"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Hero Carousel ({draftSlides.length}/{MAX_CARS_HERO_SLIDES})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab("featured")}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === "featured"
                ? "bg-[#00B14F] text-black shadow-xs"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            <span>Featured Vehicles ({draftFeaturedIds.length})</span>
          </button>
        </div>
      </div>

      {toastMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#00B14F] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {activeSubTab === "hero" ? (
        /* =====================================================================
           SUB-TAB 1: CARS HERO CAROUSEL MANAGER (Max 5 Slides)
           ===================================================================== */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols: Configured Hero Slides List & Slide Editor */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-5 rounded-2xl bg-[#111827] border border-gray-800 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-800">
                <div>
                  <h4 className="text-sm font-extrabold text-white">
                    Active Hero Carousel Slides ({draftSlides.length} / {MAX_CARS_HERO_SLIDES})
                  </h4>
                  <p className="text-[11px] text-gray-400">
                    Slides auto-advance every 4 seconds on the Cars landing page. If no slides are published, a clean static Cars introduction is shown.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveAllHeroSlides}
                  className="px-4 py-2 rounded-xl bg-[#00B14F] hover:bg-[#009241] text-black text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-md shadow-[#00B14F]/20 shrink-0"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSaving ? "Saving..." : "Save Changes"}</span>
                </button>
              </div>

              {draftSlides.length === 0 ? (
                <div className="p-8 rounded-2xl border border-dashed border-gray-800 text-center space-y-2 bg-gray-900/40">
                  <Car className="w-8 h-8 text-gray-500 mx-auto" />
                  <p className="text-xs font-bold text-gray-300">
                    No Hero Carousel slides configured.
                  </p>
                  <p className="text-[11px] text-gray-500 max-w-md mx-auto">
                    The Cars page will display a clean static showroom introduction. Select any vehicle from the right panel to add a hero slide.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {draftSlides.map((slide, idx) => {
                    const vehicle = vehicleMap.get(slide.vehicleId);
                    if (!vehicle) {
                      return (
                        <div
                          key={slide.id}
                          className="p-3.5 rounded-xl bg-gray-900 border border-gray-800 flex items-center justify-between text-xs text-gray-400"
                        >
                          <span>Vehicle record no longer exists ({slide.vehicleId})</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveHeroSlide(slide.id)}
                            className="text-red-400 hover:underline font-bold cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      );
                    }

                    const galleryPhotos = extractProductOriginalImages(vehicle);
                    const defaults = buildDefaultVehicleSlideCopy(vehicle);
                    const activePhoto =
                      slide.selectedImageUrl ||
                      galleryPhotos[0] ||
                      vehicle.image ||
                      "";
                    const isEditing = editingSlideId === slide.id;

                    return (
                      <div
                        key={slide.id}
                        className={`p-4 rounded-2xl border transition-all space-y-3 ${
                          slide.published
                            ? "bg-gray-900/90 border-gray-800"
                            : "bg-gray-950/60 border-gray-900 opacity-70"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <span className="w-6 h-6 rounded-lg bg-[#00B14F]/15 border border-[#00B14F]/30 text-[#00B14F] text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                              {idx + 1}
                            </span>

                            <div className="w-20 h-14 rounded-xl bg-black border border-gray-800 overflow-hidden shrink-0">
                              <img
                                src={resolveImageUrl(activePhoto, {
                                  width: 240,
                                })}
                                alt={vehicle.name}
                                className="w-full h-full object-cover"
                              />
                            </div>

                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                    slide.published
                                      ? "bg-emerald-500/15 text-emerald-400"
                                      : "bg-gray-800 text-gray-400"
                                  }`}
                                >
                                  {slide.published ? "Published" : "Hidden"}
                                </span>
                                <span className="text-[11px] font-bold text-[#00B14F]">
                                  {formatNaira(vehicle.price)}
                                </span>
                              </div>
                              <h5 className="text-xs sm:text-sm font-black text-white truncate mt-1">
                                {slide.headline || defaults.headline}
                              </h5>
                              <p className="text-[11px] text-gray-400 line-clamp-1">
                                {slide.supportingText || defaults.supportingText}
                              </p>
                            </div>
                          </div>

                          {/* Controls: Order, Edit, Publish/Hide, Delete */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveSlide(idx, "up")}
                              title="Move slide up"
                              className="p-1.5 rounded-lg bg-gray-800 text-gray-300 hover:text-white disabled:opacity-30 cursor-pointer"
                            >
                              <MoveUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === draftSlides.length - 1}
                              onClick={() => handleMoveSlide(idx, "down")}
                              title="Move slide down"
                              className="p-1.5 rounded-lg bg-gray-800 text-gray-300 hover:text-white disabled:opacity-30 cursor-pointer"
                            >
                              <MoveDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setEditingSlideId(isEditing ? null : slide.id)
                              }
                              title="Edit slide copy & photo"
                              className={`p-1.5 rounded-lg border cursor-pointer ${
                                isEditing
                                  ? "bg-[#00B14F] text-black border-[#00B14F]"
                                  : "bg-gray-800 text-gray-300 border-gray-700 hover:text-white"
                              }`}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleSlidePublished(slide.id)
                              }
                              title={
                                slide.published
                                  ? "Unpublish slide"
                                  : "Publish slide"
                              }
                              className="p-1.5 rounded-lg bg-gray-800 text-gray-300 hover:text-white cursor-pointer"
                            >
                              {slide.published ? (
                                <Eye className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5 text-gray-500" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveHeroSlide(slide.id)}
                              title="Remove slide"
                              className="p-1.5 rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500/25 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Expandable Slide Copy & Image Selector */}
                        {isEditing && (
                          <div className="pt-3 border-t border-gray-800 space-y-3 text-xs">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[11px] font-bold text-gray-300 mb-1">
                                  Slide Headline
                                </label>
                                <input
                                  type="text"
                                  value={slide.headline ?? ""}
                                  onChange={(e) =>
                                    handleUpdateSlideField(
                                      slide.id,
                                      "headline",
                                      e.target.value
                                    )
                                  }
                                  placeholder={defaults.headline}
                                  className="w-full bg-gray-950 border border-gray-700 rounded-xl px-3 py-2 text-xs text-white focus:border-[#00B14F] focus:outline-none font-bold"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold text-gray-300 mb-1">
                                  CTA Button Label
                                </label>
                                <input
                                  type="text"
                                  value={slide.ctaText ?? "Explore This Car"}
                                  onChange={(e) =>
                                    handleUpdateSlideField(
                                      slide.id,
                                      "ctaText",
                                      e.target.value
                                    )
                                  }
                                  placeholder="Explore This Car"
                                  className="w-full bg-gray-950 border border-gray-700 rounded-xl px-3 py-2 text-xs text-white focus:border-[#00B14F] focus:outline-none font-bold"
                                />
                              </div>
                            </div>

                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <label className="text-[11px] font-bold text-gray-300">
                                  Supporting Text
                                </label>
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleUpdateSlideField(
                                      slide.id,
                                      "headline",
                                      defaults.headline
                                    );
                                    handleUpdateSlideField(
                                      slide.id,
                                      "supportingText",
                                      defaults.supportingText
                                    );
                                  }}
                                  className="text-[10px] font-bold text-[#00B14F] hover:underline cursor-pointer"
                                >
                                  Reset to Vehicle Specs
                                </button>
                              </div>
                              <textarea
                                rows={2}
                                value={slide.supportingText ?? ""}
                                onChange={(e) =>
                                  handleUpdateSlideField(
                                    slide.id,
                                    "supportingText",
                                    e.target.value
                                  )
                                }
                                placeholder={defaults.supportingText}
                                className="w-full bg-gray-950 border border-gray-700 rounded-xl p-2.5 text-xs text-white focus:border-[#00B14F] focus:outline-none leading-relaxed"
                              />
                            </div>

                            {/* Choose Image from Vehicle's Actual Uploaded Gallery */}
                            {galleryPhotos.length > 0 && (
                              <div>
                                <label className="block text-[11px] font-bold text-gray-300 mb-1.5 flex items-center gap-1.5">
                                  <ImageIcon className="w-3.5 h-3.5 text-[#00B14F]" />
                                  <span>
                                    Choose Hero Photograph from Vehicle Gallery ({galleryPhotos.length} uploaded)
                                  </span>
                                </label>
                                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                                  {galleryPhotos.map((photoUrl, pIdx) => {
                                    const isSelectedPhoto =
                                      (slide.selectedImageUrl || galleryPhotos[0]) ===
                                      photoUrl;
                                    return (
                                      <button
                                        key={pIdx}
                                        type="button"
                                        onClick={() =>
                                          handleUpdateSlideField(
                                            slide.id,
                                            "selectedImageUrl",
                                            photoUrl
                                          )
                                        }
                                        className={`relative w-20 h-14 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                                          isSelectedPhoto
                                            ? "border-[#00B14F] ring-2 ring-[#00B14F]/30 scale-105"
                                            : "border-gray-800 opacity-70 hover:opacity-100"
                                        }`}
                                      >
                                        <img
                                          src={resolveImageUrl(photoUrl, {
                                            width: 200,
                                          })}
                                          alt={`Gallery option ${pIdx + 1}`}
                                          className="w-full h-full object-cover"
                                        />
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            <div className="flex justify-end pt-1">
                              <button
                                type="button"
                                onClick={handleSaveAllHeroSlides}
                                className="px-4 py-1.5 rounded-xl bg-[#00B14F] text-black text-xs font-black cursor-pointer"
                              >
                                Done &amp; Save Slide
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right 5 Cols: Vehicle Inventory Picker */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-5 rounded-2xl bg-[#111827] border border-gray-800 space-y-4">
              <div>
                <h4 className="text-sm font-extrabold text-white">
                  Select Vehicle from Inventory
                </h4>
                <p className="text-[11px] text-gray-400">
                  Only genuine vehicle records and photographs from your catalog can be added.
                </p>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchVehicleQuery}
                  onChange={(e) => setSearchVehicleQuery(e.target.value)}
                  placeholder="Search vehicle make, model or year..."
                  className="w-full bg-gray-900 border border-gray-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:border-[#00B14F] focus:outline-none"
                />
              </div>

              <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                {filteredInventoryVehicles.map((vehicle) => {
                  const alreadyInHero = draftSlides.some(
                    (s) => s.vehicleId === vehicle.id
                  );
                  const isMaxReached =
                    draftSlides.length >= MAX_CARS_HERO_SLIDES;

                  return (
                    <div
                      key={vehicle.id}
                      className="p-3 rounded-xl bg-gray-900 border border-gray-800 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={resolveImageUrl(vehicle.image, { width: 120 })}
                          alt={vehicle.name}
                          className="w-14 h-11 rounded-lg object-cover bg-black border border-gray-800 shrink-0"
                        />
                        <div className="min-w-0">
                          <h5 className="text-xs font-extrabold text-white truncate">
                            {vehicle.year ? `${vehicle.year} ` : ""}
                            {vehicle.name}
                          </h5>
                          <span className="text-[10px] text-gray-400 block truncate">
                            {vehicle.brand} • {vehicle.condition} •{" "}
                            <strong className="text-[#00B14F]">
                              {formatNaira(vehicle.price)}
                            </strong>
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={alreadyInHero || isMaxReached}
                        onClick={() => handleAddVehicleToHero(vehicle)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0 transition-all cursor-pointer flex items-center gap-1 ${
                          alreadyInHero
                            ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 cursor-default"
                            : isMaxReached
                            ? "bg-gray-800 text-gray-500 cursor-not-allowed"
                            : "bg-[#00B14F] hover:bg-[#009241] text-black"
                        }`}
                      >
                        {alreadyInHero ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>In Hero</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Slide</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* =====================================================================
           SUB-TAB 2: FEATURED VEHICLES COLLECTION MANAGER
           (Kept separate from the Hero Carousel)
           ===================================================================== */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="p-5 rounded-2xl bg-[#111827] border border-gray-800 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-800">
                <div>
                  <h4 className="text-sm font-extrabold text-white">
                    Featured Vehicles Collection ({draftFeaturedIds.length} Selected)
                  </h4>
                  <p className="text-[11px] text-gray-400">
                    Appears in the Featured Vehicles section below the Vehicle Type Shortcuts on the Cars page.
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 cursor-pointer bg-gray-900 px-3 py-1.5 rounded-xl border border-gray-700">
                  <input
                    type="checkbox"
                    checked={draftFeaturedPublished}
                    onChange={(e) =>
                      handleToggleFeaturedSectionPublished(e.target.checked)
                    }
                    className="w-4 h-4 accent-[#00B14F] rounded cursor-pointer"
                  />
                  <span className="text-xs font-extrabold text-white">
                    {draftFeaturedPublished ? "Published" : "Hidden"}
                  </span>
                </label>
              </div>

              {draftFeaturedIds.length === 0 ? (
                <div className="p-8 rounded-2xl border border-dashed border-gray-800 text-center space-y-2 bg-gray-900/40">
                  <Star className="w-7 h-7 text-gray-500 mx-auto" />
                  <p className="text-xs font-bold text-gray-300">
                    No vehicles selected for Featured Vehicles.
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Click any vehicle on the right to add it to the Featured Vehicles showcase.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {draftFeaturedIds.map((id, idx) => {
                    const vehicle = vehicleMap.get(id);
                    if (!vehicle) return null;

                    return (
                      <div
                        key={id}
                        className="p-3.5 rounded-xl bg-gray-900 border border-gray-800 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-6 h-6 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-black flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <img
                            src={resolveImageUrl(vehicle.image, { width: 120 })}
                            alt={vehicle.name}
                            className="w-14 h-11 rounded-lg object-cover bg-black border border-gray-800 shrink-0"
                          />
                          <div className="min-w-0">
                            <h5 className="text-xs font-extrabold text-white truncate">
                              {vehicle.year ? `${vehicle.year} ` : ""}
                              {vehicle.name}
                            </h5>
                            <span className="text-[10px] text-gray-400 block truncate">
                              {vehicle.brand} • {vehicle.condition} •{" "}
                              <strong className="text-[#00B14F]">
                                {formatNaira(vehicle.price)}
                              </strong>
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveFeaturedVehicle(idx, "up")}
                            className="p-1.5 rounded-lg bg-gray-800 text-gray-300 hover:text-white disabled:opacity-30 cursor-pointer"
                          >
                            <MoveUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === draftFeaturedIds.length - 1}
                            onClick={() =>
                              handleMoveFeaturedVehicle(idx, "down")
                            }
                            className="p-1.5 rounded-lg bg-gray-800 text-gray-300 hover:text-white disabled:opacity-30 cursor-pointer"
                          >
                            <MoveDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleVehicleInFeatured(id)}
                            className="p-1.5 rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500/25 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="p-5 rounded-2xl bg-[#111827] border border-gray-800 space-y-4">
              <div>
                <h4 className="text-sm font-extrabold text-white">
                  Add / Remove Featured Vehicles
                </h4>
                <p className="text-[11px] text-gray-400">
                  Select vehicles from your inventory to display in Featured Vehicles.
                </p>
              </div>

              <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                {filteredInventoryVehicles.map((vehicle) => {
                  const isFeatured = draftFeaturedIds.includes(vehicle.id);
                  return (
                    <div
                      key={vehicle.id}
                      onClick={() => handleToggleVehicleInFeatured(vehicle.id)}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                        isFeatured
                          ? "bg-[#00B14F]/10 border-[#00B14F]"
                          : "bg-gray-900 border-gray-800 hover:border-gray-700"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={resolveImageUrl(vehicle.image, { width: 120 })}
                          alt={vehicle.name}
                          className="w-14 h-11 rounded-lg object-cover bg-black border border-gray-800 shrink-0"
                        />
                        <div className="min-w-0">
                          <h5 className="text-xs font-extrabold text-white truncate">
                            {vehicle.year ? `${vehicle.year} ` : ""}
                            {vehicle.name}
                          </h5>
                          <span className="text-[10px] text-gray-400 block truncate">
                            {vehicle.brand} • {formatNaira(vehicle.price)}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black shrink-0 ${
                          isFeatured
                            ? "bg-[#00B14F] text-black"
                            : "bg-gray-800 text-gray-300"
                        }`}
                      >
                        {isFeatured ? "Featured" : "+ Feature"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
