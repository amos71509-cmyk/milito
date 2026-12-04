import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { Product } from "../types";

export type FeaturedCollectionId =
  | "popular_iphones"
  | "popular_android"
  | "featured_tablets"
  | "featured_laptops";

export type GadgetShopCategory = "iPhone" | "Android" | "Tablets" | "Laptops";

export interface FeaturedCollectionItemConfig {
  id: FeaturedCollectionId;
  title: string;
  categoryKey: GadgetShopCategory;
  published: boolean;
  productIds: string[];
  isCustomConfigured?: boolean;
  updatedAt?: string;
}

export interface ShopFeaturedCollectionsConfig {
  collections: Record<FeaturedCollectionId, FeaturedCollectionItemConfig>;
  updatedAt?: string;
}

export const FEATURED_COLLECTION_ORDER: FeaturedCollectionId[] = [
  "popular_iphones",
  "popular_android",
  "featured_tablets",
  "featured_laptops",
];

export const DEFAULT_SHOP_FEATURED_COLLECTIONS_CONFIG: ShopFeaturedCollectionsConfig = {
  collections: {
    popular_iphones: {
      id: "popular_iphones",
      title: "Popular iPhones",
      categoryKey: "iPhone",
      published: true,
      productIds: [],
      isCustomConfigured: false,
    },
    popular_android: {
      id: "popular_android",
      title: "Popular Android Phones",
      categoryKey: "Android",
      published: true,
      productIds: [],
      isCustomConfigured: false,
    },
    featured_tablets: {
      id: "featured_tablets",
      title: "Featured Tablets",
      categoryKey: "Tablets",
      published: true,
      productIds: [],
      isCustomConfigured: false,
    },
    featured_laptops: {
      id: "featured_laptops",
      title: "Featured Laptops",
      categoryKey: "Laptops",
      published: true,
      productIds: [],
      isCustomConfigured: false,
    },
  },
  updatedAt: new Date().toISOString(),
};

/**
 * Classifies whether a non-vehicle inventory product belongs to one of the 4 core Gadget Shop categories.
 */
export function matchesGadgetShopCategory(product: Product, category: string): boolean {
  if ((product.productType || "phone") === "vehicle") return false;

  const pBrand = (product.brand || "").toLowerCase();
  const pName = (product.name || "").toLowerCase();
  const pCat = (product.category || "").toLowerCase();
  const cat = category.toLowerCase();

  const isTablet =
    pCat === "ipad" ||
    pCat === "tablets" ||
    pCat === "tablet" ||
    pName.includes("ipad") ||
    pName.includes("tablet") ||
    pName.includes("galaxy tab") ||
    /\btab\b/.test(pName) ||
    pBrand.includes("ipad") ||
    pBrand.includes("tablet");

  const isLaptop =
    pCat === "laptops" ||
    pCat === "laptop" ||
    pName.includes("macbook") ||
    pName.includes("laptop") ||
    pName.includes("thinkpad") ||
    pName.includes("elitebook") ||
    pName.includes("probook") ||
    pName.includes("pavilion") ||
    pName.includes("xps") ||
    pName.includes("surface") ||
    pBrand.includes("laptop");

  const isWatchOrAudioOrAccessory =
    pCat === "wrist" ||
    pName.includes("watch") ||
    pName.includes("airpod") ||
    pName.includes("earbud") ||
    pName.includes("headphone") ||
    pName.includes("charger") ||
    pName.includes("power bank") ||
    pName.includes("powerbank");

  if (cat === "tablets" || cat === "tablet" || cat === "ipad") {
    return isTablet;
  }

  if (cat === "laptops" || cat === "laptop" || cat === "macbook") {
    return isLaptop;
  }

  if (cat === "iphone" || cat === "apple") {
    return (
      !isTablet &&
      !isLaptop &&
      !isWatchOrAudioOrAccessory &&
      (pBrand.includes("apple") ||
        pBrand.includes("iphone") ||
        pName.includes("iphone") ||
        pCat === "iphone")
    );
  }

  if (cat === "android") {
    return (
      !isTablet &&
      !isLaptop &&
      !isWatchOrAudioOrAccessory &&
      !pBrand.includes("apple") &&
      !pBrand.includes("iphone") &&
      !pName.includes("iphone")
    );
  }

  return pBrand.includes(cat) || pName.includes(cat) || pCat.includes(cat);
}

/**
 * Resolves the effective list of products for a featured collection from live inventory.
 * - If the admin has custom-configured the collection, strictly uses the admin's ordered `productIds`.
 * - If the collection has not yet been custom-configured in Firestore, derives initial default selections
 *   from existing inventory records matching that category so no products are duplicated or hardcoded.
 */
export function resolveCollectionProducts(
  collectionConfig: FeaturedCollectionItemConfig,
  allProducts: Product[]
): Product[] {
  const gadgetProducts = allProducts.filter((p) => (p.productType || "phone") !== "vehicle");
  const productMap = new Map<string, Product>();
  gadgetProducts.forEach((p) => productMap.set(p.id, p));

  if (collectionConfig.isCustomConfigured) {
    return collectionConfig.productIds
      .map((id) => productMap.get(id))
      .filter((p): p is Product => Boolean(p));
  }

  // If productIds were already populated, resolve them in order
  if (collectionConfig.productIds && collectionConfig.productIds.length > 0) {
    const explicit = collectionConfig.productIds
      .map((id) => productMap.get(id))
      .filter((p): p is Product => Boolean(p));
    if (explicit.length > 0) return explicit;
  }

  // Otherwise derive initial selection from existing inventory products matching this category
  return gadgetProducts
    .filter((p) => matchesGadgetShopCategory(p, collectionConfig.categoryKey))
    .slice(0, 4);
}

interface ShopFeaturedCollectionsContextType {
  config: ShopFeaturedCollectionsConfig;
  loading: boolean;
  updateCollection: (
    collectionId: FeaturedCollectionId,
    updates: Partial<Pick<FeaturedCollectionItemConfig, "published" | "productIds" | "title">>
  ) => Promise<void>;
  saveAllCollections: (newConfig: ShopFeaturedCollectionsConfig) => Promise<void>;
}

const ShopFeaturedCollectionsContext = createContext<ShopFeaturedCollectionsContextType>({
  config: DEFAULT_SHOP_FEATURED_COLLECTIONS_CONFIG,
  loading: false,
  updateCollection: async () => {},
  saveAllCollections: async () => {},
});

const STORAGE_KEY = "milito_shop_featured_collections_v1";

function normalizeCollectionsConfig(raw: any): ShopFeaturedCollectionsConfig {
  if (!raw || typeof raw !== "object") {
    return DEFAULT_SHOP_FEATURED_COLLECTIONS_CONFIG;
  }

  const rawCols = raw.collections || {};
  const normalized: Record<FeaturedCollectionId, FeaturedCollectionItemConfig> = {
    popular_iphones: {
      ...DEFAULT_SHOP_FEATURED_COLLECTIONS_CONFIG.collections.popular_iphones,
      ...(rawCols.popular_iphones || {}),
      id: "popular_iphones",
      title: rawCols.popular_iphones?.title || "Popular iPhones",
      categoryKey: "iPhone",
      published:
        typeof rawCols.popular_iphones?.published === "boolean"
          ? rawCols.popular_iphones.published
          : true,
      productIds: Array.isArray(rawCols.popular_iphones?.productIds)
        ? rawCols.popular_iphones.productIds.filter((id: any) => typeof id === "string")
        : [],
      isCustomConfigured: Boolean(rawCols.popular_iphones?.isCustomConfigured),
    },
    popular_android: {
      ...DEFAULT_SHOP_FEATURED_COLLECTIONS_CONFIG.collections.popular_android,
      ...(rawCols.popular_android || {}),
      id: "popular_android",
      title: rawCols.popular_android?.title || "Popular Android Phones",
      categoryKey: "Android",
      published:
        typeof rawCols.popular_android?.published === "boolean"
          ? rawCols.popular_android.published
          : true,
      productIds: Array.isArray(rawCols.popular_android?.productIds)
        ? rawCols.popular_android.productIds.filter((id: any) => typeof id === "string")
        : [],
      isCustomConfigured: Boolean(rawCols.popular_android?.isCustomConfigured),
    },
    featured_tablets: {
      ...DEFAULT_SHOP_FEATURED_COLLECTIONS_CONFIG.collections.featured_tablets,
      ...(rawCols.featured_tablets || {}),
      id: "featured_tablets",
      title: rawCols.featured_tablets?.title || "Featured Tablets",
      categoryKey: "Tablets",
      published:
        typeof rawCols.featured_tablets?.published === "boolean"
          ? rawCols.featured_tablets.published
          : true,
      productIds: Array.isArray(rawCols.featured_tablets?.productIds)
        ? rawCols.featured_tablets.productIds.filter((id: any) => typeof id === "string")
        : [],
      isCustomConfigured: Boolean(rawCols.featured_tablets?.isCustomConfigured),
    },
    featured_laptops: {
      ...DEFAULT_SHOP_FEATURED_COLLECTIONS_CONFIG.collections.featured_laptops,
      ...(rawCols.featured_laptops || {}),
      id: "featured_laptops",
      title: rawCols.featured_laptops?.title || "Featured Laptops",
      categoryKey: "Laptops",
      published:
        typeof rawCols.featured_laptops?.published === "boolean"
          ? rawCols.featured_laptops.published
          : true,
      productIds: Array.isArray(rawCols.featured_laptops?.productIds)
        ? rawCols.featured_laptops.productIds.filter((id: any) => typeof id === "string")
        : [],
      isCustomConfigured: Boolean(rawCols.featured_laptops?.isCustomConfigured),
    },
  };

  return {
    collections: normalized,
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

export const ShopFeaturedCollectionsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [config, setConfig] = useState<ShopFeaturedCollectionsConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return normalizeCollectionsConfig(JSON.parse(saved));
      }
    } catch (e) {
      console.warn("[ShopFeaturedCollectionsContext] Failed to read localStorage:", e);
    }
    return DEFAULT_SHOP_FEATURED_COLLECTIONS_CONFIG;
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let unsubscribeNamed: (() => void) | undefined;
    let unsubscribeDefault: (() => void) | undefined;
    let isCancelled = false;

    const timer = setTimeout(async () => {
      if (isCancelled) return;
      try {
        const [{ db, defaultDb, isFirebasePlaceholder }, { doc, onSnapshot }] = await Promise.all([
          import("../lib/firebase"),
          import("firebase/firestore"),
        ]);

        if (isCancelled || isFirebasePlaceholder || (!db && !defaultDb)) {
          setLoading(false);
          return;
        }

        const handleSnapshot = (rawData: any) => {
          const normalized = normalizeCollectionsConfig(rawData);
          setConfig(normalized);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
          } catch {}
        };

        if (db) {
          unsubscribeNamed = onSnapshot(
            doc(db, "config", "shop_featured_collections"),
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
            doc(defaultDb, "config", "shop_featured_collections"),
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
        console.warn("[ShopFeaturedCollectionsContext] Listener error:", err);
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

  const persistConfig = useCallback(async (newConfig: ShopFeaturedCollectionsConfig) => {
    setConfig(newConfig);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newConfig));
    } catch (e) {
      console.warn("[ShopFeaturedCollectionsContext] localStorage write error:", e);
    }

    try {
      const [{ db, defaultDb, isFirebasePlaceholder }, { doc, setDoc }] = await Promise.all([
        import("../lib/firebase"),
        import("firebase/firestore"),
      ]);
      const payload = JSON.parse(
        JSON.stringify(newConfig, (_k, v) => (v === undefined ? null : v))
      );
      if (!isFirebasePlaceholder && db) {
        await setDoc(doc(db, "config", "shop_featured_collections"), payload, { merge: true });
      }
      if (!isFirebasePlaceholder && defaultDb && defaultDb !== db) {
        await setDoc(doc(defaultDb, "config", "shop_featured_collections"), payload, {
          merge: true,
        });
      }
    } catch (err) {
      console.warn("[ShopFeaturedCollectionsContext] Firestore write error:", err);
    }
  }, []);

  const updateCollection = useCallback(
    async (
      collectionId: FeaturedCollectionId,
      updates: Partial<Pick<FeaturedCollectionItemConfig, "published" | "productIds" | "title">>
    ) => {
      const current = config.collections[collectionId];
      const nextCollection: FeaturedCollectionItemConfig = {
        ...current,
        ...updates,
        isCustomConfigured: true,
        updatedAt: new Date().toISOString(),
      };
      const nextConfig: ShopFeaturedCollectionsConfig = {
        ...config,
        collections: {
          ...config.collections,
          [collectionId]: nextCollection,
        },
        updatedAt: new Date().toISOString(),
      };
      await persistConfig(nextConfig);
    },
    [config, persistConfig]
  );

  const saveAllCollections = useCallback(
    async (newConfig: ShopFeaturedCollectionsConfig) => {
      await persistConfig({
        ...newConfig,
        updatedAt: new Date().toISOString(),
      });
    },
    [persistConfig]
  );

  return (
    <ShopFeaturedCollectionsContext.Provider
      value={{
        config,
        loading,
        updateCollection,
        saveAllCollections,
      }}
    >
      {children}
    </ShopFeaturedCollectionsContext.Provider>
  );
};

export const useShopFeaturedCollections = () => useContext(ShopFeaturedCollectionsContext);
