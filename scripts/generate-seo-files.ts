import fs from "fs";
import path from "path";
import { initializeApp, getApps } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import { SAMPLE_PRODUCTS } from "../src/data";
import { slugify } from "../src/utils/productUrl";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function resolveSiteBaseUrl(): string {
  const raw =
    process.env.VITE_SITE_URL ||
    process.env.SITE_URL ||
    process.env.URL ||
    process.env.DEPLOY_PRIME_URL ||
    "https://milito.ng";
  return raw.trim().replace(/\/+$/, "");
}

interface CatalogEntry {
  id: string;
  name: string;
  updatedAt?: string;
}

async function collectPublicProducts(): Promise<CatalogEntry[]> {
  const byId = new Map<string, CatalogEntry>();

  // 1. Seed from local snapshot & static catalog so offline builds always include known public items
  try {
    const snapshotPath = path.join(process.cwd(), "src", "data", "liveCatalogSnapshot.json");
    if (fs.existsSync(snapshotPath)) {
      const parsed = JSON.parse(fs.readFileSync(snapshotPath, "utf-8"));
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item?.id && (item.name || item.model)) {
            byId.set(String(item.id).trim(), {
              id: String(item.id).trim(),
              name: String(item.model || item.name),
              updatedAt: item.updatedAt || item.createdAt || undefined,
            });
          }
        }
      }
    }
  } catch (err) {
    console.warn("[SEO Generator] Snapshot read warning:", err);
  }

  for (const item of SAMPLE_PRODUCTS) {
    if (item?.id && item.name && !byId.has(String(item.id).trim())) {
      byId.set(String(item.id).trim(), {
        id: String(item.id).trim(),
        name: String(item.name),
        updatedAt: item.updatedAt || item.createdAt || undefined,
      });
    }
  }

  // 2. Query live Firestore (`product` and `products` collections) with a strict 10s timeout
  try {
    const fbConfigPath = path.join(process.cwd(), "firebase-applet-config.json");
    if (fs.existsSync(fbConfigPath)) {
      const rawConfig = JSON.parse(fs.readFileSync(fbConfigPath, "utf-8"));
      if (rawConfig.apiKey && rawConfig.apiKey !== "YOUR_API_KEY") {
        const fbApp = getApps().length === 0 ? initializeApp(rawConfig) : getApps()[0];
        const db = rawConfig.firestoreDatabaseId
          ? getFirestore(fbApp, rawConfig.firestoreDatabaseId)
          : getFirestore(fbApp);

        const fetchFirestoreWithTimeout = Promise.allSettled([
          getDocs(collection(db, "product")),
          getDocs(collection(db, "products")),
        ]);

        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Firestore sitemap query timed out after 10s")), 10000)
        );

        const results = (await Promise.race([
          fetchFirestoreWithTimeout,
          timeoutPromise,
        ])) as PromiseSettledResult<any>[];

        const [primaryRes, secondaryRes] = results;
        const mergeSnapshot = (snap: any, isPrimary: boolean) => {
          if (!snap) return;
          snap.forEach((docSnap: any) => {
            const data = docSnap.data() || {};
            const id = String(docSnap.id).trim();
            const name = String(data.model || data.name || "").trim();
            if (!id || !name) return;
            if (isPrimary || !byId.has(id)) {
              byId.set(id, {
                id,
                name,
                updatedAt: data.updatedAt || data.createdAt || undefined,
              });
            }
          });
        };

        if (secondaryRes?.status === "fulfilled") mergeSnapshot(secondaryRes.value, false);
        if (primaryRes?.status === "fulfilled") mergeSnapshot(primaryRes.value, true);
        console.log(`[SEO Generator] Merged live Firestore inventory. Total public listings: ${byId.size}`);
      }
    }
  } catch (err: any) {
    console.warn("[SEO Generator] Live Firestore fetch skipped/fallback used:", err?.message || err);
  }

  return Array.from(byId.values());
}

export async function generateSeoFiles(): Promise<{ sitemapCount: number; baseUrl: string }> {
  const baseUrl = resolveSiteBaseUrl();
  const publicDir = path.join(process.cwd(), "public");
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  const today = new Date().toISOString().split("T")[0];
  const products = await collectPublicProducts();

  const staticRoutes: Array<{ loc: string; changefreq: string; priority: string; lastmod: string }> = [
    { loc: `${baseUrl}/`, changefreq: "daily", priority: "1.0", lastmod: today },
    { loc: `${baseUrl}/?view=gadgets`, changefreq: "daily", priority: "0.9", lastmod: today },
    { loc: `${baseUrl}/?view=store`, changefreq: "daily", priority: "0.9", lastmod: today },
    { loc: `${baseUrl}/?view=vehicles`, changefreq: "daily", priority: "0.9", lastmod: today },
    { loc: `${baseUrl}/?view=swap-deals`, changefreq: "weekly", priority: "0.8", lastmod: today },
    { loc: `${baseUrl}/?view=easy-buy`, changefreq: "weekly", priority: "0.8", lastmod: today },
    { loc: `${baseUrl}/?category=iphone`, changefreq: "daily", priority: "0.8", lastmod: today },
    { loc: `${baseUrl}/?category=android`, changefreq: "daily", priority: "0.8", lastmod: today },
    { loc: `${baseUrl}/?category=ipad`, changefreq: "daily", priority: "0.8", lastmod: today },
    { loc: `${baseUrl}/?category=wrist`, changefreq: "daily", priority: "0.8", lastmod: today },
  ];

  const productRoutes = products.map((p) => {
    const slug = slugify(p.name || "device");
    const cleanId = encodeURIComponent(p.id);
    let lastmod = today;
    if (p.updatedAt) {
      const parsedDate = new Date(p.updatedAt);
      if (!Number.isNaN(parsedDate.getTime())) {
        lastmod = parsedDate.toISOString().split("T")[0];
      }
    }
    return {
      loc: `${baseUrl}/product/${slug}--${cleanId}`,
      changefreq: "weekly",
      priority: "0.7",
      lastmod,
    };
  });

  const allUrls = [...staticRoutes, ...productRoutes];

  const sitemapXml = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...allUrls.map(
      (entry) =>
        `  <url>\n` +
        `    <loc>${escapeXml(entry.loc)}</loc>\n` +
        `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>\n` +
        `    <changefreq>${entry.changefreq}</changefreq>\n` +
        `    <priority>${entry.priority}</priority>\n` +
        `  </url>`
    ),
    `</urlset>`,
    "",
  ].join("\n");

  const robotsTxt = [
    `User-agent: *`,
    `Allow: /`,
    `Disallow: /api/`,
    `Disallow: /admin`,
    `Disallow: /account`,
    `Disallow: /checkout`,
    `Disallow: /*?*admin=`,
    `Disallow: /*?*token=`,
    `Disallow: /*?*orderId=`,
    `Disallow: /*?*track=`,
    `Disallow: /*?*checkout=`,
    ``,
    `Sitemap: ${baseUrl}/sitemap.xml`,
    ``,
  ].join("\n");

  fs.writeFileSync(path.join(publicDir, "sitemap.xml"), sitemapXml, "utf-8");
  fs.writeFileSync(path.join(publicDir, "robots.txt"), robotsTxt, "utf-8");

  console.log(`[SEO Generator] Wrote public/sitemap.xml (${allUrls.length} URLs) and public/robots.txt for ${baseUrl}`);
  return { sitemapCount: allUrls.length, baseUrl };
}

// Run when invoked directly via CLI (`tsx scripts/generate-seo-files.ts`)
const isDirectRun =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  process.argv[1]?.includes("generate-seo-files");

if (isDirectRun) {
  generateSeoFiles()
    .then(() => {
      process.exit(0);
    })
    .catch((err) => {
      console.error("[SEO Generator] Fatal error:", err);
      process.exit(1);
    });
}
