import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { Product, extractProductOriginalImages, resolveImageUrl } from "../types";

export const MAX_CARS_HERO_SLIDES = 5;

export interface CarsHeroSlideConfig {
  id: string;
  vehicleId: string;
  headline?: string;
  supportingText?: string;
  ctaText?: string;
  selectedImageUrl?: string;
  published: boolean;
  order: number;
  updatedAt?: string;
}

export interface CarsShowroomConfig {
  heroSlides: CarsHeroSlideConfig[];
  isHeroCustomConfigured: boolean;
  featuredVehicleIds: string[];
  featuredPublished: boolean;
  isFeaturedCustomConfigured: boolean;
  updatedAt: string;
}

export interface ResolvedCarsHeroSlide {
  slide: CarsHeroSlideConfig;
  vehicle: Product;
  imageUrl: string;
  headline: string;
  supportingText: string;
  ctaText: string;
}

export const DEFAULT_CARS_SHOWROOM_CONFIG: CarsShowroomConfig = {
  heroSlides: [],
  isHeroCustomConfigured: false,
  featuredVehicleIds: [],
  featuredPublished: true,
  isFeaturedCustomConfigured: false,
  updatedAt: new Date().toISOString(),
};

const STORAGE_KEY = "milito_cars_showroom_config_v1";

function normalizeShowroomConfig(raw: any): CarsShowroomConfig {
  if (!raw || typeof raw !== "object") {
    return DEFAULT_CARS_SHOWROOM_CONFIG;
  }

  const rawSlides = Array.isArray(raw.heroSlides) ? raw.heroSlides : [];
  const normalizedSlides: CarsHeroSlideConfig[] = rawSlides
    .filter((s: any) => s && typeof s.vehicleId === "string" && s.vehicleId.trim().length > 0)
    .slice(0, MAX_CARS_HERO_SLIDES)
    .map((s: any, idx: number) => ({
      id: typeof s.id === "string" && s.id ? s.id : `hero_slide_${s.vehicleId}_${idx}`,
      vehicleId: s.vehicleId,
      headline: typeof s.headline === "string" ? s.headline : "",
      supportingText: typeof s.supportingText === "string" ? s.supportingText : "",
      ctaText: typeof s.ctaText === "string" && s.ctaText.trim() ? s.ctaText.trim() : "Explore This Car",
      selectedImageUrl: typeof s.selectedImageUrl === "string" ? s.selectedImageUrl : "",
      published: typeof s.published === "boolean" ? s.published : true,
      order: typeof s.order === "number" ? s.order : idx,
      updatedAt: s.updatedAt || new Date().toISOString(),
    }))
    .sort((a, b) => a.order - b.order);

  return {
    heroSlides: normalizedSlides,
    isHeroCustomConfigured: Boolean(raw.isHeroCustomConfigured),
    featuredVehicleIds: Array.isArray(raw.featuredVehicleIds)
      ? raw.featuredVehicleIds.filter((id: any) => typeof id === "string")
      : [],
    featuredPublished:
      typeof raw.featuredPublished === "boolean" ? raw.featuredPublished : true,
    isFeaturedCustomConfigured: Boolean(raw.isFeaturedCustomConfigured),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

/**
 * Generates clean, accurate headline and supporting text from an actual vehicle record.
 */
export function buildDefaultVehicleSlideCopy(vehicle: Product): {
  headline: string;
  supportingText: string;
} {
  const yearStr = vehicle.year ? `${vehicle.year} ` : "";
  const brandStr =
    vehicle.brand &&
    !vehicle.name.toLowerCase().startsWith(vehicle.brand.toLowerCase())
      ? `${vehicle.brand} `
      : "";
  const headline = `${yearStr}${brandStr}${vehicle.name}`.trim();

  const details: string[] = [];
  if (vehicle.condition) details.push(vehicle.condition);
  if (vehicle.transmission) details.push(vehicle.transmission);
  if (vehicle.engine || vehicle.engineSize) {
    details.push(String(vehicle.engine || vehicle.engineSize));
  }
  if (vehicle.mileage) {
    const m = String(vehicle.mileage);
    details.push(m.toLowerCase().includes("km") || m.toLowerCase().includes("mi") ? m : `${m} km`);
  }
  if (vehicle.location) details.push(`Available in ${vehicle.location}`);

  const supportingText =
    details.length > 0
      ? `${details.join(" • ")}. Inspected with verified customs documentation and ready for immediate order.`
      : (vehicle.description || "Verified automobile available in the MILITO showroom with complete documentation.");

  return { headline, supportingText };
}

/**
 * Resolves the active, published hero carousel slides against live vehicle records.
 * Strictly uses real vehicle records and their genuine uploaded photographs (max 5 slides).
 */
export function resolveCarsHeroSlides(
  config: CarsShowroomConfig,
  vehicles: Product[]
): ResolvedCarsHeroSlide[] {
  const vehicleMap = new Map<string, Product>();
  vehicles.forEach((v) => {
    if (v && v.id) vehicleMap.set(v.id, v);
  });

  // If admin has configured the hero carousel, strictly respect their slides and published states
  if (config.isHeroCustomConfigured) {
    const resolved: ResolvedCarsHeroSlide[] = [];
    for (const slide of config.heroSlides) {
      if (!slide.published) continue;
      const vehicle = vehicleMap.get(slide.vehicleId);
      if (!vehicle) continue;

      const originalImages = extractProductOriginalImages(vehicle);
      const primaryImage =
        (slide.selectedImageUrl && resolveImageUrl(slide.selectedImageUrl, { width: 1400, quality: "q_auto:good" })) ||
        (originalImages[0] && resolveImageUrl(originalImages[0], { width: 1400, quality: "q_auto:good" })) ||
        resolveImageUrl(vehicle.image, { width: 1400, quality: "q_auto:good" });

      if (!primaryImage) continue;

      const defaults = buildDefaultVehicleSlideCopy(vehicle);
      resolved.push({
        slide,
        vehicle,
        imageUrl: primaryImage,
        headline: slide.headline?.trim() || defaults.headline,
        supportingText: slide.supportingText?.trim() || defaults.supportingText,
        ctaText: slide.ctaText?.trim() || "Explore This Car",
      });

      if (resolved.length >= MAX_CARS_HERO_SLIDES) break;
    }
    return resolved;
  }

  // If not yet custom-configured in Firestore, derive initial slides from existing vehicle records that have real photographs
  const candidateVehicles = vehicles.filter((v) => {
    if (v.availability === "Sold Out" || v.vehicleStatus === "Sold" || v.vehicleStatus === "Sold Out") {
      return false;
    }
    const imgs = extractProductOriginalImages(v);
    return imgs.length > 0 || Boolean(resolveImageUrl(v.image));
  });

  return candidateVehicles.slice(0, MAX_CARS_HERO_SLIDES).map((vehicle, index) => {
    const imgs = extractProductOriginalImages(vehicle);
    const rawImg = imgs[0] || vehicle.image;
    const imageUrl = resolveImageUrl(rawImg, { width: 1400, quality: "q_auto:good" });
    const defaults = buildDefaultVehicleSlideCopy(vehicle);
    const defaultSlide: CarsHeroSlideConfig = {
      id: `auto_hero_${vehicle.id}`,
      vehicleId: vehicle.id,
      headline: defaults.headline,
      supportingText: defaults.supportingText,
      ctaText: index % 2 === 0 ? "Explore This Car" : "View Vehicle Details",
      selectedImageUrl: imgs[0] || vehicle.image || "",
      published: true,
      order: index,
    };

    return {
      slide: defaultSlide,
      vehicle,
      imageUrl,
      headline: defaults.headline,
      supportingText: defaults.supportingText,
      ctaText: defaultSlide.ctaText || "Explore This Car",
    };
  });
}

/**
 * Resolves the Featured Vehicles collection (separate from the hero carousel) from live vehicle inventory.
 */
export function resolveFeaturedVehicles(
  config: CarsShowroomConfig,
  vehicles: Product[]
): Product[] {
  if (!config.featuredPublished) return [];

  const vehicleMap = new Map<string, Product>();
  vehicles.forEach((v) => {
    if (v && v.id) vehicleMap.set(v.id, v);
  });

  if (config.isFeaturedCustomConfigured) {
    return config.featuredVehicleIds
      .map((id) => vehicleMap.get(id))
      .filter((v): v is Product => Boolean(v));
  }

  if (config.featuredVehicleIds.length > 0) {
    const explicit = config.featuredVehicleIds
      .map((id) => vehicleMap.get(id))
      .filter((v): v is Product => Boolean(v));
    if (explicit.length > 0) return explicit;
  }

  const flaggedFeatured = vehicles.filter((v) => v.featured);
  if (flaggedFeatured.length > 0) {
    return flaggedFeatured;
  }

  return vehicles.slice(0, 4);
}

interface CarsShowroomContextType {
  config: CarsShowroomConfig;
  loading: boolean;
  saveShowroomConfig: (newConfig: CarsShowroomConfig) => Promise<void>;
  saveHeroSlides: (slides: CarsHeroSlideConfig[]) => Promise<void>;
  saveFeaturedVehicles: (vehicleIds: string[], published: boolean) => Promise<void>;
}

const CarsShowroomContext = createContext<CarsShowroomContextType>({
  config: DEFAULT_CARS_SHOWROOM_CONFIG,
  loading: false,
  saveShowroomConfig: async () => {},
  saveHeroSlides: async () => {},
  saveFeaturedVehicles: async () => {},
});

export const CarsShowroomProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [config, setConfig] = useState<CarsShowroomConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return normalizeShowroomConfig(JSON.parse(saved));
      }
    } catch (e) {
      console.warn("[CarsShowroomContext] Failed to read localStorage:", e);
    }
    return DEFAULT_CARS_SHOWROOM_CONFIG;
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let unsubscribeNamed: (() => void) | undefined;
    let unsubscribeDefault: (() => void) | undefined;
    let isCancelled = false;

    const timer = setTimeout(async () => {
      if (isCancelled) return;
      try {
        const [{ db, defaultDb, isFirebasePlaceholder }, { doc, onSnapshot }] =
          await Promise.all([
            import("../lib/firebase"),
            import("firebase/firestore"),
          ]);

        if (isCancelled || isFirebasePlaceholder || (!db && !defaultDb)) {
          setLoading(false);
          return;
        }

        const handleSnapshot = (rawData: any) => {
          const normalized = normalizeShowroomConfig(rawData);
          setConfig(normalized);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
          } catch {}
        };

        if (db) {
          unsubscribeNamed = onSnapshot(
            doc(db, "config", "cars_showroom"),
            (snapshot) => {
              if (snapshot.exists()) {
                handleSnapshot(snapshot.data());
              }
              setLoading(false);
            },
            () => setLoading(false)
          );
        }

        if (defaultDb && defaultDb !== db) {
          unsubscribeDefault = onSnapshot(
            doc(defaultDb, "config", "cars_showroom"),
            (snapshot) => {
              if (snapshot.exists()) {
                handleSnapshot(snapshot.data());
              }
              setLoading(false);
            },
            () => setLoading(false)
          );
        }
      } catch (err) {
        console.warn("[CarsShowroomContext] Listener error:", err);
        setLoading(false);
      }
    }, 150);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
      if (unsubscribeNamed) unsubscribeNamed();
      if (unsubscribeDefault) unsubscribeDefault();
    };
  }, []);

  const persistConfig = useCallback(async (newConfig: CarsShowroomConfig) => {
    const normalized = normalizeShowroomConfig(newConfig);
    setConfig(normalized);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch (e) {
      console.warn("[CarsShowroomContext] localStorage write error:", e);
    }

    try {
      const [{ db, defaultDb, isFirebasePlaceholder }, { doc, setDoc }] =
        await Promise.all([
          import("../lib/firebase"),
          import("firebase/firestore"),
        ]);
      const payload = JSON.parse(
        JSON.stringify(normalized, (_k, v) => (v === undefined ? null : v))
      );
      if (!isFirebasePlaceholder && db) {
        await setDoc(doc(db, "config", "cars_showroom"), payload, {
          merge: true,
        });
      }
      if (!isFirebasePlaceholder && defaultDb && defaultDb !== db) {
        await setDoc(doc(defaultDb, "config", "cars_showroom"), payload, {
          merge: true,
        });
      }
    } catch (err) {
      console.warn("[CarsShowroomContext] Firestore write error:", err);
    }
  }, []);

  const saveHeroSlides = useCallback(
    async (slides: CarsHeroSlideConfig[]) => {
      const ordered = slides
        .slice(0, MAX_CARS_HERO_SLIDES)
        .map((s, idx) => ({ ...s, order: idx, updatedAt: new Date().toISOString() }));
      await persistConfig({
        ...config,
        heroSlides: ordered,
        isHeroCustomConfigured: true,
        updatedAt: new Date().toISOString(),
      });
    },
    [config, persistConfig]
  );

  const saveFeaturedVehicles = useCallback(
    async (vehicleIds: string[], published: boolean) => {
      await persistConfig({
        ...config,
        featuredVehicleIds: vehicleIds,
        featuredPublished: published,
        isFeaturedCustomConfigured: true,
        updatedAt: new Date().toISOString(),
      });
    },
    [config, persistConfig]
  );

  return (
    <CarsShowroomContext.Provider
      value={{
        config,
        loading,
        saveShowroomConfig: persistConfig,
        saveHeroSlides,
        saveFeaturedVehicles,
      }}
    >
      {children}
    </CarsShowroomContext.Provider>
  );
};

export const useCarsShowroom = () => useContext(CarsShowroomContext);
