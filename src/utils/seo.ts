import { Product, extractProductOriginalImages, resolveImageUrl } from "../types";
import { getProductPath } from "./productUrl";
import { formatNaira, getProductDisplayId, MILITO_WHATSAPP_CLEAN_NUMBER } from "./whatsapp";
import { getStockStatus } from "./stockUtils";
import type { CategoryKey } from "../components/CategoryShoppingPage";

export type AppPageView = "gateway" | "gadgets" | "store" | "vehicles" | "swap-deals" | "easy-buy";

export interface SeoRouteInput {
  activePage: AppPageView;
  activeCategory: CategoryKey | null;
  publicProductRoute: { productId: string; source: string; slug?: string } | null;
  activeProduct: Product | null;
  isResolvingProduct: boolean;
  isNoIndexContext: boolean; // Admin dashboard, login modal, checkout modal, tracker modal
  easyBuyStep?: number;
}

const DEFAULT_SITE_URL = "https://milito.ng";

/**
 * Resolves the canonical public origin for the site.
 * Priority: VITE_SITE_URL -> current browser origin (when http/https) -> fallback domain.
 */
export function getCanonicalOrigin(): string {
  try {
    const envUrl = (import.meta as any)?.env?.VITE_SITE_URL;
    if (typeof envUrl === "string" && envUrl.trim().length > 0) {
      return envUrl.trim().replace(/\/+$/, "");
    }
  } catch {
    // ignore
  }

  if (typeof window !== "undefined" && window.location) {
    const { origin, protocol, host } = window.location;
    if (origin && origin !== "null" && origin !== "about:blank" && /^https?:\/\//i.test(origin)) {
      return origin.replace(/\/+$/, "");
    }
    if (protocol && host && /^https?:$/i.test(protocol)) {
      return `${protocol}//${host}`.replace(/\/+$/, "");
    }
  }

  return DEFAULT_SITE_URL;
}

function truncateText(text: string, maxLength: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 3).trim()}...`;
}

function buildProductDescription(product: Product): string {
  const priceText = product.price > 0 ? formatNaira(product.price) : "";
  const isVehicle =
    product.productType === "vehicle" ||
    Boolean(product.year || product.transmission || product.mileage || product.fuelType);

  if (isVehicle) {
    const parts = [
      product.year ? `${product.year}` : "",
      product.brand || "",
      product.name,
      product.condition ? `(${product.condition})` : "",
      priceText ? `for ${priceText} total purchase price including clearing` : "",
      product.transmission ? `${product.transmission}` : "",
      product.mileage ? `${product.mileage} mileage` : "",
      product.location ? `Available via MILITO Automotive (${product.location})` : "Order online via MILITO Automotive Nigeria.",
    ].filter(Boolean);
    return truncateText(parts.join(" • "), 160);
  }

  const storage = product.storageOptions?.[0] || "";
  const battery = product.batteryCondition || product.batteryHealth || "";
  const stockInfo = getStockStatus(product);
  const parts = [
    `Buy ${product.name}`,
    product.condition ? `(${product.condition}${storage ? `, ${storage}` : ""})` : storage ? `(${storage})` : "",
    priceText ? `for ${priceText}` : "",
    battery ? `Battery: ${battery}` : "",
    !stockInfo.isSoldOut ? "35-point QC verified with nationwide Nigeria delivery." : "Request restock alert at MILITO TECH HOME.",
  ].filter(Boolean);

  if (product.description && product.description.trim().length > 25 && parts.join(" ").length < 100) {
    parts.push(product.description.trim());
  }

  return truncateText(parts.join(" "), 160);
}

function buildProductTitle(product: Product): string {
  const isVehicle =
    product.productType === "vehicle" ||
    Boolean(product.year || product.transmission || product.mileage || product.fuelType);
  const priceText = product.price > 0 ? formatNaira(product.price) : "";

  if (isVehicle) {
    const titlePrefix = [
      product.year ? String(product.year) : "",
      product.brand && !product.name.toLowerCase().startsWith(product.brand.toLowerCase()) ? product.brand : "",
      product.name,
    ]
      .filter(Boolean)
      .join(" ");
    const base = priceText ? `${titlePrefix} – ${priceText}` : titlePrefix;
    return truncateText(`${base} | MILITO AUTO`, 68);
  }

  const storage = product.storageOptions?.[0] ? ` ${product.storageOptions[0]}` : "";
  const base = priceText
    ? `${product.name}${storage} (${product.condition}) – ${priceText}`
    : `${product.name}${storage} (${product.condition})`;
  return truncateText(`${base} | MILITO TECH HOME`, 68);
}

const CATEGORY_SEO: Record<CategoryKey, { title: string; description: string }> = {
  iphone: {
    title: "Buy Brand New & UK Used iPhones in Nigeria | MILITO TECH HOME",
    description:
      "Shop factory-unlocked Brand New & Grade A UK Used iPhones with verified battery health, 35-point QC check, and fast nationwide delivery in Nigeria.",
  },
  android: {
    title: "Buy Samsung, Google Pixel & Android Phones | MILITO TECH HOME",
    description:
      "Shop verified Samsung Galaxy, Google Pixel, Tecno, Infinix, and Xiaomi Android smartphones with transparent pricing and delivery across Nigeria.",
  },
  ipad: {
    title: "Buy Apple iPad Pro, Air & Tablets in Nigeria | MILITO TECH HOME",
    description:
      "Explore certified Apple iPad Pro, iPad Air, and iPad 10th Gen Wi-Fi and Cellular tablets verified by MILITO TECH HOME with fast Nigeria delivery.",
  },
  wrist: {
    title: "Buy Apple Watch & Galaxy Smartwatches | MILITO TECH HOME",
    description:
      "Shop authentic Apple Watch and Samsung Galaxy Watch wearables verified by MILITO 35-point quality check with nationwide delivery across Nigeria.",
  },
};

export function buildVerifiedBusinessSchema(origin: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": `${origin}/#organization`,
    name: "MILITO TECH HOME",
    alternateName: "MILITO AUTOMOTIVE",
    url: `${origin}/`,
    description:
      "Nigeria's premier marketplace for brand new and premium UK-used smartphones, instant trade-in valuations, Easy Buy installments, and verified vehicle importation with nationwide delivery.",
    telephone: `+${MILITO_WHATSAPP_CLEAN_NUMBER}`,
    email: "support@militotech.com",
    priceRange: "₦₦ - ₦₦₦₦",
    currenciesAccepted: "NGN",
    areaServed: {
      "@type": "Country",
      name: "Nigeria",
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        opens: "08:00",
        closes: "18:00",
      },
    ],
    address: {
      "@type": "PostalAddress",
      streetAddress: "Olayeni Street, Computer Village",
      addressLocality: "Ikeja",
      addressRegion: "Lagos",
      addressCountry: "NG",
    },
    department: [
      {
        "@type": "LocalBusiness",
        name: "MILITO TECH HOME - Lagos Desk Office",
        telephone: `+${MILITO_WHATSAPP_CLEAN_NUMBER}`,
        email: "support@militotech.com",
        address: {
          "@type": "PostalAddress",
          streetAddress: "Olayeni Street, Computer Village",
          addressLocality: "Ikeja",
          addressRegion: "Lagos",
          addressCountry: "NG",
        },
      },
      {
        "@type": "LocalBusiness",
        name: "MILITO TECH HOME - Abuja Experience Center",
        telephone: `+${MILITO_WHATSAPP_CLEAN_NUMBER}`,
        email: "sales@militotech.com",
        address: {
          "@type": "PostalAddress",
          streetAddress: "Suite B34, Wuse Plaza, Wuse Zone 5",
          addressLocality: "Wuse 2",
          addressRegion: "Abuja, FCT",
          addressCountry: "NG",
        },
      },
    ],
  };
}

export function buildVerifiedProductSchema(product: Product, origin: string) {
  const isVehicle =
    product.productType === "vehicle" ||
    Boolean(product.year || product.transmission || product.mileage || product.fuelType);
  const canonicalUrl = `${origin}${getProductPath(product)}`;
  const rawImages = extractProductOriginalImages(product)
    .map((img) => resolveImageUrl(img, { width: 1000, brand: product.brand }))
    .filter((url) => Boolean(url) && !url.startsWith("data:"));

  const stockInfo = getStockStatus(product);
  const conditionLower = (product.condition || "").toLowerCase();
  const schemaCondition = conditionLower.includes("brand new") || conditionLower === "new" || conditionLower === "sealed"
    ? "https://schema.org/NewCondition"
    : "https://schema.org/UsedCondition";

  const productDisplayName = isVehicle
    ? [
        product.year ? String(product.year) : "",
        product.brand && !product.name.toLowerCase().startsWith(product.brand.toLowerCase()) ? product.brand : "",
        product.name,
      ]
        .filter(Boolean)
        .join(" ")
        .trim()
    : product.name;

  const productSchema: Record<string, any> = {
    "@context": "https://schema.org",
    "@type": isVehicle ? ["Product", "Car"] : "Product",
    "@id": `${canonicalUrl}#product`,
    name: productDisplayName,
    sku: getProductDisplayId(product),
    url: canonicalUrl,
    description: buildProductDescription(product),
    itemCondition: schemaCondition,
  };

  if (product.brand) {
    productSchema.brand = {
      "@type": "Brand",
      name: product.brand,
    };
  }

  if (rawImages.length > 0) {
    productSchema.image = rawImages;
  }

  if (product.price > 0) {
    productSchema.offers = {
      "@type": "Offer",
      url: canonicalUrl,
      priceCurrency: "NGN",
      price: Number(product.price),
      availability: stockInfo.isSoldOut ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      itemCondition: schemaCondition,
      seller: {
        "@type": "Organization",
        name: "MILITO TECH HOME",
        url: `${origin}/`,
      },
    };
  }

  if (isVehicle) {
    if (product.year) productSchema.vehicleModelDate = String(product.year);
    if (product.transmission) productSchema.vehicleTransmission = product.transmission;
    if (product.fuelType) productSchema.fuelType = product.fuelType;
    if (product.bodyType) productSchema.bodyType = product.bodyType;
    if (product.driveType) productSchema.driveWheelConfiguration = product.driveType;
    if (product.vin) productSchema.vehicleIdentificationNumber = product.vin;
    const extColor = product.exteriorColor || (typeof product.color === "string" ? product.color : undefined);
    if (extColor) productSchema.color = extColor;
    if (product.mileage) {
      productSchema.mileageFromOdometer = {
        "@type": "QuantitativeValue",
        value: String(product.mileage).replace(/[^\d.]/g, "") || String(product.mileage),
        unitCode: String(product.mileage).toLowerCase().includes("mi") ? "SMI" : "KMT",
      };
    }
  } else {
    productSchema.category = product.categorySlug || "Smartphones & Electronics";
  }

  const parentSectionUrl = isVehicle ? `${origin}/?view=vehicles` : `${origin}/?view=store`;
  const parentSectionName = isVehicle ? "Vehicles" : "Store";

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: `${origin}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: parentSectionName,
        item: parentSectionUrl,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: productDisplayName,
        item: canonicalUrl,
      },
    ],
  };

  return [productSchema, breadcrumbSchema];
}

function setMetaTag(attr: "name" | "property", key: string, content: string) {
  if (typeof document === "undefined") return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  if (el.getAttribute("content") !== content) {
    el.setAttribute("content", content);
  }
}

function setCanonicalLink(href: string) {
  if (typeof document === "undefined") return;
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  if (link.getAttribute("href") !== href) {
    link.setAttribute("href", href);
  }
}

function setJsonLdScripts(schemas: Record<string, any>[]) {
  if (typeof document === "undefined") return;
  const existing = document.head.querySelectorAll('script[data-milito-seo-ld="true"]');
  existing.forEach((node) => node.remove());

  schemas.forEach((schema) => {
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.setAttribute("data-milito-seo-ld", "true");
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);
  });
}

/**
 * Checks if current browser URL carries private or admin parameters that should never be indexed.
 */
export function hasPrivateOrAdminUrlParams(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  const path = window.location.pathname.toLowerCase();
  if (path.startsWith("/admin") || path.startsWith("/account") || path.startsWith("/checkout")) {
    return true;
  }
  return (
    params.has("admin") ||
    params.has("token") ||
    params.has("orderId") ||
    params.has("track") ||
    params.has("checkout")
  );
}

/**
 * Applies full document <head> SEO metadata, canonical URLs, robots directives,
 * OpenGraph/Twitter tags, and verified Schema.org JSON-LD for the active route.
 */
export function applyRouteSeo(input: SeoRouteInput): void {
  if (typeof document === "undefined") return;

  const origin = getCanonicalOrigin();
  const isPrivateUrl = hasPrivateOrAdminUrlParams();
  let title = "MILITO TECH HOME | Genuine Smartphones, Swap Deals & Autos Nigeria";
  let description =
    "Shop genuine Brand New & Grade A UK Used smartphones, instant phone swap deals, Easy Buy weekly plans, and verified Tokunbo cars in Nigeria.";
  let canonicalUrl = `${origin}/`;
  let robots = input.isNoIndexContext || isPrivateUrl ? "noindex, nofollow" : "index, follow";
  let ogType = "website";
  let ogImage = `${origin}/discovery-cards/iphone.webp`;
  const schemas: Record<string, any>[] = [];

  if (input.publicProductRoute) {
    if (input.activeProduct) {
      title = buildProductTitle(input.activeProduct);
      description = buildProductDescription(input.activeProduct);
      canonicalUrl = `${origin}${getProductPath(input.activeProduct)}`;
      ogType = "product";
      const imgs = extractProductOriginalImages(input.activeProduct)
        .map((img) => resolveImageUrl(img, { width: 1000, brand: input.activeProduct?.brand }))
        .filter((url) => Boolean(url) && !url.startsWith("data:"));
      if (imgs.length > 0) {
        ogImage = imgs[0];
      }
      schemas.push(...buildVerifiedProductSchema(input.activeProduct, origin));
      schemas.push(buildVerifiedBusinessSchema(origin));
    } else if (input.isResolvingProduct) {
      title = "Loading Verified Listing | MILITO TECH HOME";
      description = "Fetching verified specifications and pricing from MILITO TECH HOME live inventory.";
      canonicalUrl = `${origin}/product/${encodeURIComponent(input.publicProductRoute.productId)}`;
    } else {
      title = "Listing Unavailable | MILITO TECH HOME";
      description = "This listing is currently unavailable. Explore live verified smartphones and vehicles at MILITO TECH HOME.";
      canonicalUrl = `${origin}/?view=store`;
      robots = "noindex, follow";
    }
  } else if (input.activeCategory && CATEGORY_SEO[input.activeCategory]) {
    const catMeta = CATEGORY_SEO[input.activeCategory];
    title = catMeta.title;
    description = catMeta.description;
    canonicalUrl = `${origin}/?category=${input.activeCategory}`;
    const cardImgMap: Record<CategoryKey, string> = {
      iphone: `${origin}/discovery-cards/iphone.webp`,
      android: `${origin}/discovery-cards/android.jpg`,
      ipad: `${origin}/discovery-cards/ipad.jpg`,
      wrist: `${origin}/discovery-cards/wrist.jpg`,
    };
    ogImage = cardImgMap[input.activeCategory];
    schemas.push(buildVerifiedBusinessSchema(origin));
  } else {
    switch (input.activePage) {
      case "gadgets":
        title = "Verified Smartphones, iPads & Tech Deals Nigeria | MILITO TECH HOME";
        description =
          "Shop 35-point QC checked Brand New & UK Used smartphones, iPads, and smartwatches with Pay Small Small Easy Buy and nationwide Nigeria delivery.";
        canonicalUrl = `${origin}/?view=gadgets`;
        break;
      case "store":
        title = "Shop Verified Phones, iPads & Smartwatches | MILITO TECH HOME";
        description =
          "Browse live inventory of factory-unlocked iPhone, Samsung Galaxy, Google Pixel, iPad, and smartwatch deals with transparent NGN pricing across Nigeria.";
        canonicalUrl = `${origin}/?view=store`;
        break;
      case "vehicles":
        title = "Verified Tokunbo & Nigerian Used Vehicles | MILITO AUTOMOTIVE";
        description =
          "Order inspected Foreign Used (Tokunbo) and Nigerian Used cars with authentic Nigeria Customs clearance, deposit protection, and nationwide delivery.";
        canonicalUrl = `${origin}/?view=vehicles`;
        break;
      case "swap-deals":
        title = "Phone Swap & Trade-In Valuation Nigeria | MILITO TECH HOME";
        description =
          "Trade in your current smartphone for an instant valuation and seamless upgrade to Brand New or UK Used phones at MILITO TECH HOME.";
        canonicalUrl = `${origin}/?view=swap-deals`;
        break;
      case "easy-buy":
        title = "Easy Buy Pay Small Small Weekly Plans | MILITO TECH HOME";
        description =
          "Spread the cost of smartphones, iPads, and smartwatches over 4, 8, or 12 weeks with a 30% or 50% deposit and transparent weekly payment terms.";
        canonicalUrl = `${origin}/?view=easy-buy`;
        break;
      case "gateway":
      default:
        title = "MILITO TECH HOME | Genuine Smartphones, Swap Deals & Autos Nigeria";
        description =
          "Shop genuine Brand New & Grade A UK Used smartphones, instant phone swap deals, Easy Buy weekly plans, and verified Tokunbo cars in Nigeria.";
        canonicalUrl = `${origin}/`;
        break;
    }
    schemas.push(buildVerifiedBusinessSchema(origin));
  }

  document.title = title;
  setCanonicalLink(canonicalUrl);

  setMetaTag("name", "description", description);
  setMetaTag("name", "robots", robots);

  setMetaTag("property", "og:site_name", "MILITO TECH HOME");
  setMetaTag("property", "og:type", ogType);
  setMetaTag("property", "og:title", title);
  setMetaTag("property", "og:description", description);
  setMetaTag("property", "og:url", canonicalUrl);
  setMetaTag("property", "og:image", ogImage);
  setMetaTag("property", "og:locale", "en_NG");

  setMetaTag("name", "twitter:card", "summary_large_image");
  setMetaTag("name", "twitter:title", title);
  setMetaTag("name", "twitter:description", description);
  setMetaTag("name", "twitter:image", ogImage);

  if (input.isNoIndexContext || isPrivateUrl) {
    setJsonLdScripts([]);
  } else {
    setJsonLdScripts(schemas);
  }
}
