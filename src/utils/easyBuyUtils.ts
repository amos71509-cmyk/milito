/**
 * MILITO TECH HOME - EasyBuy Store & Instalment Engine Utility
 * Shared product inventory with dedicated EasyBuy initial payment,
 * repayment plans, customer-friendly EasyBuy descriptions, and full upfront disclosure.
 */

import { Product } from "../types";

const nairaFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export const formatNaira = (amount: number): string => {
  return nairaFormatter.format(Number(amount) || 0);
};

export interface EasyBuyCalculation {
  price: number;
  depositPercent: number;
  depositAmount: number;
  balanceAmount: number;
  weeks: 4 | 8 | 12;
  weeklyAmount: number;
}

export interface ProductEasyBuyPlanBreakdown {
  initialPayment: number;
  remainingBalance: number;
  duration: number;
  availableDurations: number[];
  frequency: "weekly" | "monthly";
  frequencyUnitLabel: string; // "week" | "month"
  frequencyPluralLabel: string; // "Weeks" | "Months"
  instalmentAmount: number;
  applicableFees: number;
  totalPayable: number;
  easyBuyDescription: string;
  easyBuyTerms: string;
}

/**
 * Checks whether an inventory product is available in stock and enabled for EasyBuy.
 * - Must be a gadget (not a vehicle)
 * - Must be enabled for EasyBuy (defaults to true for existing gadgets unless disabled by admin)
 * - Must be available and have stock > 0
 */
export function isProductEasyBuyEligible(product: Product): boolean {
  if (!product) return false;
  if ((product.productType || "phone") === "vehicle") return false;
  if (product.easyBuyEnabled === false) return false;
  if (product.availability === "Sold Out") return false;
  const stockQty =
    typeof product.stockQuantity === "number"
      ? product.stockQuantity
      : typeof product.quantity === "number"
      ? product.quantity
      : 1;
  if (stockQty <= 0) return false;
  return true;
}

/**
 * Computes the primary EasyBuy Initial Payment for a product.
 * Never returns the normal Shop selling price as the EasyBuy card price.
 * Uses admin-configured fixed initial payment if set (and less than price),
 * otherwise uses admin-configured deposit percentage (default 30%).
 */
export function getProductInitialPayment(product: Product): number {
  const basePrice = Math.max(0, Number(product?.price) || 0);
  if (basePrice <= 0) return 0;

  if (
    typeof product.easyBuyInitialPayment === "number" &&
    product.easyBuyInitialPayment > 0 &&
    product.easyBuyInitialPayment < basePrice
  ) {
    return Math.round(product.easyBuyInitialPayment);
  }

  const pct =
    typeof product.easyBuyDepositPercent === "number" &&
    product.easyBuyDepositPercent >= 10 &&
    product.easyBuyDepositPercent <= 90
      ? product.easyBuyDepositPercent
      : 30;

  const calculated = Math.round((basePrice * pct) / 100);
  // Round to nearest ₦500 for clean customer presentation
  return Math.max(500, Math.round(calculated / 500) * 500);
}

/**
 * Returns the separate EasyBuy-specific customer-friendly description for a product.
 * Explains clearly that the customer can obtain the gadget by paying the initial amount
 * after approval and completing the remaining balance through an agreed instalment plan,
 * while keeping technical specifications connected to the original product data.
 */
export function getProductEasyBuyDescription(product: Product): string {
  if (
    typeof product?.easyBuyDescription === "string" &&
    product.easyBuyDescription.trim().length > 0
  ) {
    return product.easyBuyDescription.trim();
  }

  const initialAmt = formatNaira(getProductInitialPayment(product));
  const storageText =
    Array.isArray(product?.storageOptions) && product.storageOptions.length > 0
      ? ` (${product.storageOptions.join(" / ")})`
      : "";
  const conditionText = product?.condition ? `${product.condition} ` : "";
  const freq = product?.easyBuyFrequency === "monthly" ? "monthly" : "weekly";
  const durations =
    Array.isArray(product?.easyBuyDurations) && product.easyBuyDurations.length > 0
      ? product.easyBuyDurations
      : freq === "monthly"
      ? [1, 2, 3]
      : [4, 8, 12];
  const unitLabel = freq === "monthly" ? "month" : "week";
  const durationRange =
    durations.length > 1
      ? `${Math.min(...durations)} to ${Math.max(...durations)} ${unitLabel}s`
      : `${durations[0]} ${unitLabel}s`;

  return `Take home this verified ${conditionText}${product?.name || "device"}${storageText} through MILITO EasyBuy. Start by paying an initial payment of ${initialAmt} after quick eligibility approval, collect your gadget immediately, and spread the remaining balance across a transparent ${durationRange} ${freq} instalment plan with zero hidden charges.`;
}

/**
 * Returns the payment terms and collection conditions for EasyBuy.
 */
export function getProductEasyBuyTerms(product: Product): string {
  if (
    typeof product?.easyBuyTerms === "string" &&
    product.easyBuyTerms.trim().length > 0
  ) {
    return product.easyBuyTerms.trim();
  }

  return "1. Valid government-issued ID and basic verification are required for approval.\n2. Your initial payment is paid only after your EasyBuy application is approved.\n3. Collect your gadget immediately upon confirming your initial payment.\n4. Remaining balance is paid according to your selected instalment schedule.";
}

/**
 * Computes the complete, transparent financial breakdown for a product on EasyBuy.
 */
export function calculateProductEasyBuyPlan(
  product: Product,
  selectedDuration?: number
): ProductEasyBuyPlanBreakdown {
  const basePrice = Math.max(0, Number(product?.price) || 0);
  const initialPayment = getProductInitialPayment(product);
  const frequency: "weekly" | "monthly" =
    product?.easyBuyFrequency === "monthly" ? "monthly" : "weekly";

  const defaultDurations = frequency === "monthly" ? [1, 2, 3] : [4, 8, 12];
  const availableDurations =
    Array.isArray(product?.easyBuyDurations) && product.easyBuyDurations.length > 0
      ? [...product.easyBuyDurations].sort((a, b) => a - b)
      : defaultDurations;

  const duration =
    selectedDuration && availableDurations.includes(selectedDuration)
      ? selectedDuration
      : availableDurations[0] || (frequency === "monthly" ? 3 : 8);

  const applicableFees =
    typeof product?.easyBuyFee === "number" && product.easyBuyFee >= 0
      ? Math.round(product.easyBuyFee)
      : 0;

  const remainingBalance = Math.max(0, basePrice - initialPayment + applicableFees);

  let instalmentAmount = 0;
  if (duration > 0 && remainingBalance > 0) {
    instalmentAmount = Math.ceil(remainingBalance / duration / 100) * 100;
  }

  const totalPayable = initialPayment + remainingBalance;

  return {
    initialPayment,
    remainingBalance,
    duration,
    availableDurations,
    frequency,
    frequencyUnitLabel: frequency === "monthly" ? "month" : "week",
    frequencyPluralLabel: frequency === "monthly" ? "Months" : "Weeks",
    instalmentAmount,
    applicableFees,
    totalPayable,
    easyBuyDescription: getProductEasyBuyDescription(product),
    easyBuyTerms: getProductEasyBuyTerms(product),
  };
}

/**
 * Legacy helper maintained for compatibility.
 */
export function calculateEasyBuy(
  price: number,
  weeks: 4 | 8 | 12 = 12,
  depositPercent: number = 30
): EasyBuyCalculation {
  const safePrice = Math.max(0, Number(price) || 0);
  const depositAmount = Math.round((safePrice * depositPercent) / 100);
  const balanceAmount = Math.max(0, safePrice - depositAmount);

  let weeklyAmount = 0;
  if (weeks > 0 && balanceAmount > 0) {
    const rawWeekly = balanceAmount / weeks;
    weeklyAmount = Math.ceil(rawWeekly / 100) * 100;
  }

  return {
    price: safePrice,
    depositPercent,
    depositAmount,
    balanceAmount,
    weeks,
    weeklyAmount,
  };
}

/**
 * Generates WhatsApp click-to-chat URL for an EasyBuy Product Application
 * with complete upfront financial commitment disclosure.
 */
export function generateProductEasyBuyApplicationUrl(params: {
  product: Product;
  selectedDuration: number;
  selectedStorage?: string;
  selectedColor?: string;
  customerName?: string;
  customerPhone?: string;
  customerLocation?: string;
}): string {
  const {
    product,
    selectedDuration,
    selectedStorage,
    selectedColor,
    customerName,
    customerPhone,
    customerLocation,
  } = params;

  const plan = calculateProductEasyBuyPlan(product, selectedDuration);
  const storageInfo =
    selectedStorage ||
    (Array.isArray(product.storageOptions) && product.storageOptions[0]) ||
    "Standard";

  const lines = [
    "Hello MILITO TECH HOME 👋",
    "",
    "I would like to apply for *MILITO EasyBuy* for the following gadget:",
    "",
    `📱 *Gadget:* ${product.name} (${product.condition})`,
    `💾 *Variant:* ${storageInfo}${selectedColor ? ` • ${selectedColor}` : ""}`,
    `💳 *Initial Payment:* ${formatNaira(plan.initialPayment)}`,
    `📉 *Remaining Balance:* ${formatNaira(plan.remainingBalance)}`,
    `📅 *Repayment Duration:* ${plan.duration} ${plan.frequencyPluralLabel}`,
    `🔄 *Instalment Amount:* ${formatNaira(plan.instalmentAmount)} / ${plan.frequencyUnitLabel}`,
    `🧾 *Applicable Fees:* ${plan.applicableFees > 0 ? formatNaira(plan.applicableFees) : "₦0 (No extra fees)"}`,
    `💰 *Total Payable:* ${formatNaira(plan.totalPayable)}`,
  ];

  if (customerName || customerPhone || customerLocation) {
    lines.push("");
    lines.push("*Applicant Details:*");
    if (customerName) lines.push(`👤 Name: ${customerName}`);
    if (customerPhone) lines.push(`📞 Phone: ${customerPhone}`);
    if (customerLocation) lines.push(`📍 Location: ${customerLocation}`);
  }

  lines.push(
    "",
    "I have reviewed the initial payment, instalment schedule, and total payable amount. Please guide me on approval and collection."
  );

  const encoded = encodeURIComponent(lines.join("\n"));
  return `https://wa.me/2348162017129?text=${encoded}`;
}

export function generateEasyBuyWhatsAppUrl(
  deviceName: string,
  price: number,
  weeks: 4 | 8 | 12 = 12,
  depositPercent: number = 30
): string {
  const calc = calculateEasyBuy(price, weeks, depositPercent);

  const lines = [
    "Hello MILITO TECH HOME 👋",
    "",
    "I would like to start an Easy Buy installment plan:",
    "",
    `📱 Device: ${deviceName.trim() || "Gadget in Store"}`,
    `💵 Full Price: ${formatNaira(calc.price)}`,
    `🔒 Deposit (${calc.depositPercent}%): ${formatNaira(calc.depositAmount)}`,
    `📅 Duration: ${calc.weeks} Weeks`,
    `💰 Weekly Payment: ${formatNaira(calc.weeklyAmount)} / week`,
    "",
    "I have my valid ID ready. Please guide me on agreeing the payment schedule before delivery.",
  ];

  const encoded = encodeURIComponent(lines.join("\n"));
  return `https://wa.me/2348162017129?text=${encoded}`;
}
