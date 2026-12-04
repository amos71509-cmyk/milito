import { Product, getImageCanonicalKey } from "../types";

/**
 * Normalizes a Firestore document from either `product` or `products` collection
 * into a strongly typed MILITO catalog Product.
 */
export function parseFirestoreProductDoc(id: string, data: Record<string, any>): Product {
  // Safely extract main thumbnail URL as a string (thumbnail -> image -> galleryImages[0] -> gallery[0] -> imagePublicId -> imageUrl)
  let mainImg = "";
  if (data.thumbnail && typeof data.thumbnail === "object" && (data.thumbnail.secure_url || data.thumbnail.url)) {
    mainImg = data.thumbnail.secure_url || data.thumbnail.url;
  } else if (typeof data.thumbnail === "string" && data.thumbnail.trim().length > 0) {
    mainImg = data.thumbnail.trim();
  } else if (data.image) {
    mainImg = typeof data.image === "object" ? ((data.image as any).secure_url || (data.image as any).url || "") : String(data.image).trim();
  } else if (Array.isArray(data.galleryImages) && data.galleryImages.length > 0) {
    const g0 = data.galleryImages[0];
    mainImg = typeof g0 === "object" && g0 !== null ? (g0.secure_url || g0.url || "") : String(g0).trim();
  } else if (Array.isArray(data.gallery) && data.gallery.length > 0) {
    const g0 = data.gallery[0];
    mainImg = typeof g0 === "object" && g0 !== null ? (g0.secure_url || g0.url || "") : String(g0).trim();
  } else if (data.imagePublicId && typeof data.imagePublicId === "string") {
    mainImg = `https://res.cloudinary.com/militotech/image/upload/${data.imagePublicId.trim()}`;
  } else if (data.public_id && typeof data.public_id === "string") {
    mainImg = `https://res.cloudinary.com/militotech/image/upload/${data.public_id.trim()}`;
  } else if (Array.isArray(data.galleryPublicIds) && data.galleryPublicIds[0]) {
    mainImg = `https://res.cloudinary.com/militotech/image/upload/${data.galleryPublicIds[0].trim()}`;
  } else if (data.imageUrl) {
    mainImg = String(data.imageUrl).trim();
  } else if (data.secure_url) {
    mainImg = String(data.secure_url).trim();
  }

  if (!mainImg || mainImg === "[object Object]") {
    mainImg = "";
  }

  // Parse thumbnail object
  const parsedThumbnail = (data.thumbnail && typeof data.thumbnail === "object" && (data.thumbnail.secure_url || data.thumbnail.url))
    ? { secure_url: data.thumbnail.secure_url || data.thumbnail.url, public_id: data.thumbnail.public_id || data.imagePublicId || "" }
    : { secure_url: mainImg, public_id: data.imagePublicId || data.public_id || "" };

  // Parse galleryImages array of CloudinaryImageMeta
  let rawGalleryImages: any[] = [];
  if (Array.isArray(data.galleryImages) && data.galleryImages.length > 0) {
    rawGalleryImages = data.galleryImages.map((g: any, idx: number) => {
      if (typeof g === "object" && g !== null) {
        return {
          secure_url: g.secure_url || g.url || g.previewUrl || "",
          public_id: g.public_id || (data.galleryPublicIds && data.galleryPublicIds[idx]) || "",
          original_filename: g.original_filename || `Image ${idx + 1}`,
          width: Number(g.width) || 0,
          height: Number(g.height) || 0,
          format: g.format || "jpg",
          bytes: Number(g.bytes) || 0,
          created_at: g.created_at || data.createdAt || new Date().toISOString()
        };
      }
      return {
        secure_url: String(g),
        public_id: (data.galleryPublicIds && data.galleryPublicIds[idx]) || "",
        original_filename: `Image ${idx + 1}`,
        width: 0,
        height: 0,
        format: "jpg",
        bytes: 0,
        created_at: data.createdAt || new Date().toISOString()
      };
    }).filter((g: any) => Boolean(g.secure_url));
  } else if (Array.isArray(data.gallery) && data.gallery.length > 0) {
    rawGalleryImages = data.gallery.map((g: any, idx: number) => {
      const url = typeof g === "object" && g !== null ? (g.secure_url || g.url) : String(g);
      return {
        secure_url: url,
        public_id: data.galleryPublicIds?.[idx] || "",
        original_filename: `Image ${idx + 1}`,
        width: 0,
        height: 0,
        format: "jpg",
        bytes: 0,
        created_at: data.createdAt || new Date().toISOString()
      };
    }).filter((g: any) => Boolean(g.secure_url));
  } else if (Array.isArray(data.galleryPublicIds) && data.galleryPublicIds.length > 0) {
    rawGalleryImages = data.galleryPublicIds.map((pid: string, idx: number) => ({
      secure_url: `https://res.cloudinary.com/militotech/image/upload/${pid.trim()}`,
      public_id: data.galleryPublicIds[idx] || "",
      original_filename: `Image ${idx + 1}`,
      width: 0,
      height: 0,
      format: "jpg",
      bytes: 0,
      created_at: data.createdAt || new Date().toISOString()
    })).filter((g: any) => Boolean(g.secure_url));
  } else if (mainImg) {
    rawGalleryImages = [{
      secure_url: mainImg,
      public_id: parsedThumbnail.public_id || data.imagePublicId || "",
      original_filename: "Main Photo",
      width: 0,
      height: 0,
      format: "jpg",
      bytes: 0,
      created_at: data.createdAt || new Date().toISOString()
    }];
  }

  // Deduplicate parsed gallery items strictly by canonical key
  const seenKeySet = new Set<string>();
  const parsedGalleryImages: any[] = [];
  for (const item of rawGalleryImages) {
    const k = getImageCanonicalKey(item.secure_url) || getImageCanonicalKey(item);
    if (k && !seenKeySet.has(k)) {
      seenKeySet.add(k);
      parsedGalleryImages.push(item);
    }
  }

  const galUrls: string[] = parsedGalleryImages.map(g => g.secure_url).filter(Boolean);
  const galPids: string[] = parsedGalleryImages.map(g => g.public_id).filter(Boolean);

  const isVehicle =
    data.productType === "vehicle" ||
    Boolean(
      data.year ||
      data.transmission ||
      data.mileage ||
      data.fuelType ||
      ["Toyota", "Lexus", "Mercedes-Benz", "Honda", "Hyundai", "Kia", "Ford", "Land Rover", "BMW", "Audi", "Nissan", "Mazda"].includes(data.brand)
    );

  return {
    id,
    productType: isVehicle ? "vehicle" : (data.productType || "phone"),
    name: data.model || data.name || "Unknown Model",
    brand: data.brand || "Other",
    condition: data.condition || (isVehicle ? "Foreign Used" : "Premium UK Used"),
    price: Number(data.price) || 0,
    originalPrice: Number(data.originalPrice) || Number(data.price) * 1.2,
    badge: data.badge || (isVehicle ? "Verified Direct Tokunbo / Nigerian Used" : "Verified Grade A++"),
    image: (parsedGalleryImages[0]?.secure_url) || mainImg,
    imagePublicId: (parsedGalleryImages[0]?.public_id) || parsedThumbnail.public_id || data.imagePublicId || "",
    thumbnail: parsedGalleryImages[0] ? { secure_url: parsedGalleryImages[0].secure_url, public_id: parsedGalleryImages[0].public_id } : parsedThumbnail,
    galleryImages: parsedGalleryImages,
    gallery: galUrls,
    galleryPublicIds: galPids,
    year: data.year || undefined,
    mileage: data.mileage || undefined,
    mileageNumber: data.mileageNumber || undefined,
    transmission: data.transmission || undefined,
    fuelType: data.fuelType || undefined,
    engine: data.engine || data.engineSize || undefined,
    engineSize: data.engineSize || data.engine || undefined,
    driveType: data.driveType || undefined,
    bodyType: data.bodyType || undefined,
    location: data.location || undefined,
    vehicleStatus: data.vehicleStatus || undefined,
    documentation: data.documentation || undefined,
    exteriorColor: data.exteriorColor || (typeof data.color === "string" ? data.color : undefined),
    color: data.exteriorColor || (typeof data.color === "string" ? data.color : undefined),
    interiorColor: data.interiorColor || undefined,
    series: data.series || undefined,
    customBrand: data.customBrand || undefined,
    customModel: data.customModel || undefined,
    vin: data.vin || undefined,
    vehicleFeatures: Array.isArray(data.vehicleFeatures) ? data.vehicleFeatures : (Array.isArray(data.features) ? data.features : undefined),
    storageOptions: data.storageOptions || (Array.isArray(data.storage) ? data.storage : data.storage ? [data.storage] : (isVehicle ? [] : ["128GB"])),
    colorOptions: data.colorOptions || (Array.isArray(data.color) ? data.color : []),
    batteryHealth: data.batteryHealth || undefined,
    batteryHealthValue: data.batteryHealthValue || data.batteryHealth || undefined,
    batteryCondition: data.batteryCondition || undefined,
    deviceLockStatus: data.deviceLockStatus || undefined,
    faceId: data.faceId || undefined,
    fingerprint: data.fingerprint || undefined,
    networkCapability: data.networkCapability || undefined,
    network: data.network || undefined,
    description: data.description || "",
    specs: data.specs || (isVehicle ? undefined : {
      screen: "6.7-inch OLED",
      camera: "48MP Quad Pixel",
      chipset: "Bionic CPU Logic",
      batterySize: "3900 mAh",
      os: "Latest Version Unlocked",
      warranty: "1-Year Warranty",
      simType: "1 Physical SIM + active eSIM"
    }),
    rating: Number(data.rating) || 4.9,
    reviewsCount: Number(data.reviewsCount) || 1,
    stockQuantity: typeof data.stockQuantity === "number"
      ? Number(data.stockQuantity)
      : typeof data.quantity === "number"
      ? Number(data.quantity)
      : (data.status === "Sold Out" || data.availability === "Sold Out" ? 0 : 5),
    quantity: typeof data.stockQuantity === "number"
      ? Number(data.stockQuantity)
      : typeof data.quantity === "number"
      ? Number(data.quantity)
      : (data.status === "Sold Out" || data.availability === "Sold Out" ? 0 : 5),
    availability: (typeof data.stockQuantity === "number" && Number(data.stockQuantity) <= 0) || (typeof data.quantity === "number" && Number(data.quantity) <= 0) || data.status === "Sold Out" || data.availability === "Sold Out" ? "Sold Out" : (data.status || data.availability || "In Stock"),
    featured: !!data.featured,
    categorySlug: data.categorySlug || (isVehicle ? "vehicles" : "phones"),
    assignedAccessories: Array.isArray(data.assignedAccessories) ? data.assignedAccessories : undefined,
    assignedAccessoryIds: Array.isArray(data.assignedAccessoryIds) ? data.assignedAccessoryIds : undefined,
    easyBuyEnabled:
      typeof data.easyBuyEnabled === "boolean"
        ? data.easyBuyEnabled
        : !isVehicle,
    easyBuyInitialPayment:
      typeof data.easyBuyInitialPayment === "number" && data.easyBuyInitialPayment > 0
        ? Number(data.easyBuyInitialPayment)
        : undefined,
    easyBuyDepositPercent:
      typeof data.easyBuyDepositPercent === "number" && data.easyBuyDepositPercent > 0
        ? Number(data.easyBuyDepositPercent)
        : 30,
    easyBuyDescription:
      typeof data.easyBuyDescription === "string" && data.easyBuyDescription.trim().length > 0
        ? data.easyBuyDescription.trim()
        : undefined,
    easyBuyDurations:
      Array.isArray(data.easyBuyDurations) && data.easyBuyDurations.length > 0
        ? data.easyBuyDurations.map((n: any) => Number(n)).filter((n: number) => n > 0)
        : [4, 8, 12],
    easyBuyFrequency:
      data.easyBuyFrequency === "monthly" || data.easyBuyFrequency === "weekly"
        ? data.easyBuyFrequency
        : "weekly",
    easyBuyFee:
      typeof data.easyBuyFee === "number" && data.easyBuyFee >= 0
        ? Number(data.easyBuyFee)
        : 0,
    easyBuyTerms:
      typeof data.easyBuyTerms === "string" && data.easyBuyTerms.trim().length > 0
        ? data.easyBuyTerms.trim()
        : undefined,
    createdAt: data.createdAt || "",
    updatedAt: data.updatedAt || ""
  };
}
