/**
 * MILITO TECH HOME - Easy Buy Utility
 * Installment buying calculator and WhatsApp link generator
 */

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

/**
 * Calculates Easy Buy installment numbers.
 * Deposit percentage (30% or 50%) of price, balance split over the weeks,
 * rounded up to the nearest ₦100.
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
 * Generates WhatsApp click-to-chat URL for Easy Buy with prefilled plan details.
 */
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
