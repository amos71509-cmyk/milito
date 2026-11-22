import React, { useState, useMemo } from "react";
import {
  CreditCard,
  Smartphone,
  Wallet,
  CalendarRange,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Calculator,
  MessageCircle,
  BadgePercent,
  Check,
  ShoppingBag
} from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  calculateEasyBuy,
  formatNaira,
  generateEasyBuyWhatsAppUrl
} from "../utils/easyBuyUtils";

interface EasyBuySectionProps {
  onExploreStore?: () => void;
  onBack?: () => void;
}

interface PresetDevice {
  name: string;
  price: number;
  tag: string;
}

const PRESET_DEVICES: PresetDevice[] = [
  { name: "iPhone 13", price: 650000, tag: "Popular" },
  { name: "Galaxy A05s", price: 180000, tag: "Budget" },
  { name: "iPhone 15 Pro Max", price: 1450000, tag: "Flagship" },
  { name: "Samsung S24 Ultra", price: 1350000, tag: "Power" },
  { name: "Apple Watch Series 8", price: 280000, tag: "Smartwatch" },
  { name: "iPad 10th Gen", price: 480000, tag: "Tablet" }
];

const STEPS = [
  { number: 1, title: "What is Easy Buy" },
  { number: 2, title: "Pick Your Device" },
  { number: 3, title: "Choose Your Plan" },
  { number: 4, title: "Start Your Easy Buy" }
] as const;

export default function EasyBuySection({ onExploreStore, onBack }: EasyBuySectionProps) {
  const shouldReduceMotion = useReducedMotion();

  // Step-by-step state (1 to 4)
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);
  const [direction, setDirection] = useState<number>(1);

  // Device & Plan State
  const [selectedDeviceIndex, setSelectedDeviceIndex] = useState<number>(0);
  const [customPrice, setCustomPrice] = useState<number>(650000);
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
  const [customDeviceName, setCustomDeviceName] = useState<string>("My Preferred Device");
  const [weeks, setWeeks] = useState<4 | 8 | 12>(12);
  const [depositPercent, setDepositPercent] = useState<30 | 50>(30);

  // Active price and title
  const activePrice = isCustomMode
    ? customPrice
    : PRESET_DEVICES[selectedDeviceIndex]?.price || 650000;
  const activeDeviceName = isCustomMode
    ? customDeviceName.trim() || "Custom Device"
    : PRESET_DEVICES[selectedDeviceIndex]?.name || "iPhone 13";

  // Live calculation
  const calculation = useMemo(() => {
    return calculateEasyBuy(activePrice, weeks, depositPercent);
  }, [activePrice, weeks, depositPercent]);

  // WhatsApp click URL
  const whatsAppUrl = useMemo(() => {
    return generateEasyBuyWhatsAppUrl(activeDeviceName, activePrice, weeks, depositPercent);
  }, [activeDeviceName, activePrice, weeks, depositPercent]);

  const handleSelectPreset = (index: number) => {
    setIsCustomMode(false);
    setSelectedDeviceIndex(index);
    setCustomPrice(PRESET_DEVICES[index].price);
  };

  const goToStep = (targetStep: 1 | 2 | 3 | 4) => {
    setDirection(targetStep > currentStep ? 1 : -1);
    setCurrentStep(targetStep);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleNext = () => {
    if (currentStep < 4) {
      goToStep((currentStep + 1) as 1 | 2 | 3 | 4);
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      goToStep((currentStep - 1) as 1 | 2 | 3 | 4);
    }
  };

  const slideVariants = {
    enter: (dir: number) =>
      shouldReduceMotion
        ? { opacity: 0 }
        : { x: dir > 0 ? 40 : -40, opacity: 0 },
    center: {
      x: 0,
      opacity: 1
    },
    exit: (dir: number) =>
      shouldReduceMotion
        ? { opacity: 0 }
        : { x: dir > 0 ? -40 : 40, opacity: 0 }
  };

  return (
    <section
      id="easy-buy"
      className="relative w-full min-h-[calc(100vh-80px)] bg-[#080C14] text-white py-8 sm:py-12 lg:py-16 border-b border-gray-800/80 overflow-hidden"
    >
      {/* Background ambient decorative glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-[#00B14F]/[0.06] rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-20 right-10 w-[350px] h-[350px] bg-emerald-500/[0.04] rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Top Bar: Optional Back to Home + Step Progress Indicator */}
        <div className="mb-8 sm:mb-10 space-y-5">
          <div className="flex items-center justify-between gap-3">
            {onBack ? (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-gray-300 hover:text-[#00B14F] transition-colors cursor-pointer group"
              >
                <ArrowLeft className="w-4 h-4 text-[#00B14F] transition-transform group-hover:-translate-x-1" />
                <span>Back to Gadgets</span>
              </button>
            ) : (
              <div />
            )}

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#111827] border border-gray-800 text-xs font-extrabold text-gray-300">
              <span className="text-[#00B14F] font-black">Step {currentStep} of 4</span>
              <span className="text-gray-600">•</span>
              <span className="text-white">{STEPS[currentStep - 1].title}</span>
            </div>
          </div>

          {/* Progress Bar & Interactive Step Dots */}
          <div className="bg-[#111827]/90 border border-gray-800/90 rounded-2xl p-3 sm:p-4">
            {/* Segmented Progress Track */}
            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              {STEPS.map((step) => {
                const isActive = currentStep === step.number;
                const isCompleted = currentStep > step.number;
                return (
                  <button
                    key={step.number}
                    type="button"
                    onClick={() => goToStep(step.number)}
                    className="group text-left focus:outline-none cursor-pointer"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className={`w-6 h-6 rounded-full text-[11px] font-black flex items-center justify-center transition-all shrink-0 ${
                          isActive
                            ? "bg-[#00B14F] text-black shadow-[0_0_12px_rgba(0,177,79,0.5)] scale-105"
                            : isCompleted
                            ? "bg-[#00B14F]/20 text-[#00B14F] border border-[#00B14F]/40"
                            : "bg-gray-900 text-gray-500 border border-gray-800"
                        }`}
                      >
                        {isCompleted ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : step.number}
                      </span>
                      <span
                        className={`text-[11px] sm:text-xs font-extrabold truncate transition-colors hidden sm:inline ${
                          isActive
                            ? "text-white"
                            : isCompleted
                            ? "text-gray-300 group-hover:text-white"
                            : "text-gray-500 group-hover:text-gray-400"
                        }`}
                      >
                        {step.title}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-gray-900 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isActive || isCompleted ? "bg-[#00B14F] w-full" : "w-0"
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Step Content Area */}
        <AnimatePresence mode="wait" custom={direction}>
          {currentStep === 1 && (
            <motion.div
              key="step-1"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="space-y-8 sm:space-y-10"
            >
              {/* Heading */}
              <div className="text-center max-w-3xl mx-auto">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#00B14F]/10 border border-[#00B14F]/30 text-[#00B14F] text-xs font-black uppercase tracking-wider mb-3 shadow-xs">
                  <CreditCard className="w-3.5 h-3.5 text-[#00B14F]" />
                  <span>EASY BUY</span>
                </div>

                <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-[1.15]">
                  Can't Pay Once? <span className="text-[#00B14F]">Pay Small Small.</span>
                </h1>

                <p className="text-gray-400 mt-3 sm:mt-4 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto">
                  Spread the cost of any device in the store over weeks, with a simple deposit and a schedule you agree before delivery.
                </p>
              </div>

              {/* 3 Step Explainer Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                {/* Card 1 */}
                <div className="bg-[#111827] border border-gray-800 hover:border-gray-700 rounded-2xl p-6 transition-all duration-300 relative group flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-12 h-12 rounded-xl bg-[#00B14F]/10 border border-[#00B14F]/20 flex items-center justify-center text-[#00B14F] group-hover:bg-[#00B14F] group-hover:text-black transition-colors duration-300">
                        <Smartphone className="w-6 h-6 stroke-[2]" />
                      </div>
                      <span className="text-xs font-black font-mono text-gray-500 uppercase tracking-widest bg-gray-900 px-2.5 py-1 rounded-lg border border-gray-800">
                        01
                      </span>
                    </div>
                    <h2 className="text-base sm:text-lg font-black text-white group-hover:text-[#00B14F] transition-colors">
                      Pick Your Device
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-400 mt-2 leading-relaxed">
                      Any phone, iPad or smartwatch in the store qualifies. Choose your model, storage, and preferred grade.
                    </p>
                  </div>
                  <div className="pt-4 mt-4 border-t border-gray-800/80 flex items-center gap-1.5 text-[11px] font-bold text-gray-400">
                    <Sparkles className="w-3.5 h-3.5 text-[#00B14F]" />
                    <span>Full catalogue eligible</span>
                  </div>
                </div>

                {/* Card 2 */}
                <div className="bg-[#111827] border border-gray-800 hover:border-gray-700 rounded-2xl p-6 transition-all duration-300 relative group flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-12 h-12 rounded-xl bg-[#00B14F]/10 border border-[#00B14F]/20 flex items-center justify-center text-[#00B14F] group-hover:bg-[#00B14F] group-hover:text-black transition-colors duration-300">
                        <Wallet className="w-6 h-6 stroke-[2]" />
                      </div>
                      <span className="text-xs font-black font-mono text-gray-500 uppercase tracking-widest bg-gray-900 px-2.5 py-1 rounded-lg border border-gray-800">
                        02
                      </span>
                    </div>
                    <h2 className="text-base sm:text-lg font-black text-white group-hover:text-[#00B14F] transition-colors">
                      Pay a Deposit
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-400 mt-2 leading-relaxed">
                      30% to 50% today. A manageable initial down payment to securely lock in your chosen gadget.
                    </p>
                  </div>
                  <div className="pt-4 mt-4 border-t border-gray-800/80 flex items-center gap-1.5 text-[11px] font-bold text-gray-400">
                    <BadgePercent className="w-3.5 h-3.5 text-[#00B14F]" />
                    <span>30% – 50% flexible deposit</span>
                  </div>
                </div>

                {/* Card 3 */}
                <div className="bg-[#111827] border border-gray-800 hover:border-gray-700 rounded-2xl p-6 transition-all duration-300 relative group flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-12 h-12 rounded-xl bg-[#00B14F]/10 border border-[#00B14F]/20 flex items-center justify-center text-[#00B14F] group-hover:bg-[#00B14F] group-hover:text-black transition-colors duration-300">
                        <CalendarRange className="w-6 h-6 stroke-[2]" />
                      </div>
                      <span className="text-xs font-black font-mono text-gray-500 uppercase tracking-widest bg-gray-900 px-2.5 py-1 rounded-lg border border-gray-800">
                        03
                      </span>
                    </div>
                    <h2 className="text-base sm:text-lg font-black text-white group-hover:text-[#00B14F] transition-colors">
                      Spread the Balance
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-400 mt-2 leading-relaxed">
                      Spread over 4 to 12 weeks. Your schedule is agreed and written down before delivery.
                    </p>
                  </div>
                  <div className="pt-4 mt-4 border-t border-gray-800/80 flex items-center gap-1.5 text-[11px] font-bold text-gray-400">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#00B14F]" />
                    <span>4, 8 or 12 weeks schedule</span>
                  </div>
                </div>
              </div>

              {/* Three Trust Lines Under the Cards */}
              <div className="bg-[#111827]/70 border border-gray-800/90 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-xs sm:text-sm font-bold text-gray-300">
                <div className="inline-flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#00B14F] shrink-0" />
                  <span>Valid ID required.</span>
                </div>
                <div className="inline-flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#00B14F] shrink-0" />
                  <span>Your payment schedule is agreed before delivery.</span>
                </div>
                <div className="inline-flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#00B14F] shrink-0" />
                  <span>No hidden charges.</span>
                </div>
              </div>

              {/* Step 1 CTA Footer */}
              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={handleNext}
                  className="w-full sm:w-auto min-w-[260px] inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-[#00B14F] hover:bg-[#009643] active:scale-98 text-black font-black text-sm sm:text-base uppercase tracking-wider shadow-[0_8px_25px_rgba(0,177,79,0.3)] transition-all cursor-pointer"
                >
                  <span>See How It Works</span>
                  <ArrowRight className="w-5 h-5 stroke-[2.5]" />
                </button>
              </div>
            </motion.div>
          )}

          {currentStep === 2 && (
            <motion.div
              key="step-2"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="bg-gradient-to-b from-[#111827] to-[#0D131F] border border-gray-800 rounded-3xl p-5 sm:p-8 shadow-2xl space-y-6"
            >
              {/* Header & Mode Switch */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-800">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#00B14F]/15 border border-[#00B14F]/30 flex items-center justify-center text-[#00B14F] shrink-0">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#00B14F] block">
                      Step 2 of 4
                    </span>
                    <h1 className="text-xl sm:text-2xl font-black text-white">
                      Pick Your Device
                    </h1>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Choose a popular model from the store or enter a custom device price.
                    </p>
                  </div>
                </div>

                {/* Store Models vs Custom Price Tabs */}
                <div className="flex items-center gap-1 bg-gray-900 p-1 rounded-xl border border-gray-800 text-xs self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setIsCustomMode(false)}
                    className={`px-3.5 py-2 rounded-lg font-extrabold transition cursor-pointer ${
                      !isCustomMode
                        ? "bg-[#00B14F] text-black shadow-xs"
                        : "text-gray-400 hover:text-white"
                    }`}
                  >
                    Store Models
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCustomMode(true)}
                    className={`px-3.5 py-2 rounded-lg font-extrabold transition cursor-pointer ${
                      isCustomMode
                        ? "bg-[#00B14F] text-black shadow-xs"
                        : "text-gray-400 hover:text-white"
                    }`}
                  >
                    Custom Price
                  </button>
                </div>
              </div>

              {/* Tab Content */}
              {!isCustomMode ? (
                <div className="space-y-4">
                  <label className="block text-xs font-black uppercase tracking-wider text-gray-400">
                    Select a Popular Store Model
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {PRESET_DEVICES.map((item, idx) => {
                      const isSelected = selectedDeviceIndex === idx;
                      const previewCalc = calculateEasyBuy(item.price, weeks, depositPercent);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSelectPreset(idx)}
                          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                            isSelected
                              ? "bg-[#00B14F]/15 border-[#00B14F] shadow-md shadow-[#00B14F]/10"
                              : "bg-gray-900/80 border-gray-800 hover:border-gray-700 text-gray-300"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                                isSelected
                                  ? "bg-[#00B14F] text-black"
                                  : "bg-gray-800 text-gray-400"
                              }`}
                            >
                              {item.tag}
                            </span>
                            {isSelected && (
                              <CheckCircle2 className="w-4 h-4 text-[#00B14F] shrink-0" />
                            )}
                          </div>
                          <div className="mt-3">
                            <span className="text-sm font-black text-white block truncate">
                              {item.name}
                            </span>
                            <span className="text-sm font-mono font-extrabold text-[#00B14F] mt-0.5 block">
                              {formatNaira(item.price)}
                            </span>
                          </div>
                          <div className="mt-3 pt-2.5 border-t border-gray-800/80 text-[11px] text-gray-400 font-medium">
                            {formatNaira(previewCalc.depositAmount)} deposit · {formatNaira(previewCalc.weeklyAmount)}/wk
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-5 bg-gray-900/60 border border-gray-800 rounded-2xl p-4 sm:p-6">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-gray-400 mb-2">
                      Device Name
                    </label>
                    <input
                      type="text"
                      value={customDeviceName}
                      onChange={(e) => setCustomDeviceName(e.target.value)}
                      placeholder="e.g. iPhone 14 Pro Max 256GB"
                      className="w-full px-4 py-3 bg-gray-950 border border-gray-800 rounded-xl text-sm font-bold text-white placeholder-gray-500 focus:outline-none focus:border-[#00B14F]"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-black uppercase tracking-wider text-gray-400">
                        Device Price (₦)
                      </label>
                      <span className="text-base sm:text-lg font-mono font-black text-[#00B14F]">
                        {formatNaira(customPrice)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={100000}
                      max={2500000}
                      step={10000}
                      value={customPrice}
                      onChange={(e) => setCustomPrice(Number(e.target.value))}
                      className="w-full accent-[#00B14F] cursor-pointer h-2 rounded-lg"
                    />
                    <div className="flex justify-between text-[10px] text-gray-500 font-mono mt-1.5">
                      <span>₦100,000</span>
                      <span>₦1,000,000</span>
                      <span>₦2,500,000</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Currently Selected Device Bar */}
              <div className="p-4 rounded-2xl bg-gray-950/90 border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#00B14F] shrink-0" />
                  <span className="text-xs text-gray-400 font-bold">Selected Device:</span>
                  <span className="text-xs sm:text-sm font-black text-white truncate">
                    {activeDeviceName}
                  </span>
                </div>
                <span className="text-sm sm:text-base font-mono font-black text-[#00B14F]">
                  {formatNaira(activePrice)}
                </span>
              </div>

              {/* Back / Next Navigation */}
              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-gray-200 font-extrabold text-xs sm:text-sm border border-gray-800 transition cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#00B14F] hover:bg-[#009643] active:scale-98 text-black font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg shadow-[#00B14F]/25 transition cursor-pointer"
                >
                  <span>Next: Choose Your Plan</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            </motion.div>
          )}

          {currentStep === 3 && (
            <motion.div
              key="step-3"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="bg-gradient-to-b from-[#111827] to-[#0D131F] border border-gray-800 rounded-3xl p-5 sm:p-8 shadow-2xl space-y-6"
            >
              {/* Step 3 Header */}
              <div className="flex items-center gap-3 pb-5 border-b border-gray-800">
                <div className="w-11 h-11 rounded-2xl bg-[#00B14F]/15 border border-[#00B14F]/30 flex items-center justify-center text-[#00B14F] shrink-0">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#00B14F] block">
                    Step 3 of 4
                  </span>
                  <h1 className="text-xl sm:text-2xl font-black text-white">
                    Choose Your Plan
                  </h1>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Pick your duration and initial deposit for <strong className="text-white">{activeDeviceName}</strong> ({formatNaira(activePrice)}).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Controls: Duration & Deposit (7 Cols) */}
                <div className="lg:col-span-7 space-y-6">
                  {/* Duration Selector (4, 8 or 12 weeks) */}
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-gray-400 mb-2.5">
                      1. Choose Repayment Duration
                    </label>
                    <div className="grid grid-cols-3 gap-2.5">
                      {([
                        { w: 4, label: "4 Weeks", sub: "1 Month" },
                        { w: 8, label: "8 Weeks", sub: "2 Months" },
                        { w: 12, label: "12 Weeks", sub: "3 Months (Popular)" }
                      ] as const).map((opt) => {
                        const isSelected = weeks === opt.w;
                        return (
                          <button
                            key={opt.w}
                            type="button"
                            onClick={() => setWeeks(opt.w)}
                            className={`py-3.5 px-2 rounded-xl border text-center transition cursor-pointer flex flex-col items-center justify-center ${
                              isSelected
                                ? "bg-[#00B14F] text-black border-[#00B14F] font-black shadow-md shadow-[#00B14F]/20"
                                : "bg-gray-900 border-gray-800 text-gray-300 hover:border-gray-700"
                            }`}
                          >
                            <span className="text-xs sm:text-sm font-black">{opt.label}</span>
                            <span
                              className={`text-[10px] ${
                                isSelected ? "text-black/80 font-bold" : "text-gray-500 font-medium"
                              } mt-0.5`}
                            >
                              {opt.sub}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Deposit Selector (30% or 50%) */}
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-gray-400 mb-2.5">
                      2. Choose Today's Deposit Percentage
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setDepositPercent(30)}
                        className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                          depositPercent === 30
                            ? "bg-[#00B14F]/20 border-[#00B14F] text-[#00B14F]"
                            : "bg-gray-900 border-gray-800 text-gray-400 hover:text-white"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs sm:text-sm font-black">30% Deposit</span>
                          {depositPercent === 30 && <CheckCircle2 className="w-4 h-4 text-[#00B14F]" />}
                        </div>
                        <p className="text-[11px] text-gray-400 mt-1">
                          Lowest initial down payment ({formatNaira(Math.round((activePrice * 30) / 100))})
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDepositPercent(50)}
                        className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                          depositPercent === 50
                            ? "bg-[#00B14F]/20 border-[#00B14F] text-[#00B14F]"
                            : "bg-gray-900 border-gray-800 text-gray-400 hover:text-white"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs sm:text-sm font-black">50% Deposit</span>
                          {depositPercent === 50 && <CheckCircle2 className="w-4 h-4 text-[#00B14F]" />}
                        </div>
                        <p className="text-[11px] text-gray-400 mt-1">
                          Smaller weekly balance ({formatNaira(Math.round((activePrice * 50) / 100))})
                        </p>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Live Payment Summary Card (5 Cols) */}
                <div className="lg:col-span-5 bg-gray-950/90 border border-gray-800 rounded-2xl p-5 space-y-4">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#00B14F] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Live Payment Summary</span>
                  </span>

                  {/* Weekly Highlight */}
                  <div className="bg-[#111827] border border-[#00B14F]/30 rounded-2xl p-4 text-center space-y-1">
                    <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                      Weekly Payment ({weeks} Weeks)
                    </span>
                    <div className="text-3xl sm:text-4xl font-black text-[#00B14F] font-mono tracking-tight">
                      {formatNaira(calculation.weeklyAmount)}
                    </div>
                    <span className="text-[10px] text-gray-400 font-medium block">
                      rounded up to the nearest ₦100
                    </span>
                  </div>

                  {/* Breakdown List */}
                  <div className="space-y-2.5 text-xs divide-y divide-gray-800/80 pt-1">
                    <div className="flex items-center justify-between pt-2">
                      <span className="text-gray-400">Selected Device:</span>
                      <span className="font-bold text-white truncate max-w-[170px]">{activeDeviceName}</span>
                    </div>
                    <div className="flex items-center justify-between pt-2">
                      <span className="text-gray-400">Total Price:</span>
                      <span className="font-mono font-bold text-white">{formatNaira(calculation.price)}</span>
                    </div>
                    <div className="flex items-center justify-between pt-2 text-[#00B14F]">
                      <span className="font-extrabold">Deposit ({calculation.depositPercent}%):</span>
                      <span className="font-mono font-black">{formatNaira(calculation.depositAmount)}</span>
                    </div>
                    <div className="flex items-center justify-between pt-2 text-gray-300">
                      <span className="font-bold">Balance to Spread:</span>
                      <span className="font-mono font-black">{formatNaira(calculation.balanceAmount)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Back / Next Navigation */}
              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-gray-200 font-extrabold text-xs sm:text-sm border border-gray-800 transition cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#00B14F] hover:bg-[#009643] active:scale-98 text-black font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg shadow-[#00B14F]/25 transition cursor-pointer"
                >
                  <span>Next: Start Your Easy Buy</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            </motion.div>
          )}

          {currentStep === 4 && (
            <motion.div
              key="step-4"
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="bg-gradient-to-b from-[#111827] to-[#0D131F] border border-gray-800 rounded-3xl p-5 sm:p-8 shadow-2xl space-y-6"
            >
              {/* Step 4 Header */}
              <div className="text-center max-w-xl mx-auto space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-[#00B14F]/15 border border-[#00B14F]/30 flex items-center justify-center text-[#00B14F] mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#00B14F] block">
                  Step 4 of 4 • Ready to Close
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-white">
                  Start Your Easy Buy
                </h1>
                <p className="text-xs sm:text-sm text-gray-400">
                  Your installment plan is ready. One tap sends your device and chosen schedule directly to our Easy Buy desk on WhatsApp.
                </p>
              </div>

              {/* Final Plan Review Card */}
              <div className="bg-gray-950/90 border border-gray-800 rounded-2xl p-5 sm:p-6 max-w-2xl mx-auto space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-800">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-gray-400 block">
                      Chosen Device
                    </span>
                    <h2 className="text-base sm:text-lg font-black text-white">
                      {activeDeviceName}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => goToStep(2)}
                      className="text-[11px] font-extrabold text-[#00B14F] hover:underline cursor-pointer"
                    >
                      Change Device
                    </button>
                    <span className="text-gray-700">•</span>
                    <button
                      type="button"
                      onClick={() => goToStep(3)}
                      className="text-[11px] font-extrabold text-[#00B14F] hover:underline cursor-pointer"
                    >
                      Change Plan
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="bg-[#111827] border border-gray-800/80 rounded-xl p-3">
                    <span className="text-[10px] font-bold text-gray-400 uppercase block">Full Price</span>
                    <span className="text-sm font-mono font-black text-white mt-1 block">
                      {formatNaira(calculation.price)}
                    </span>
                  </div>
                  <div className="bg-[#111827] border border-[#00B14F]/30 rounded-xl p-3">
                    <span className="text-[10px] font-bold text-[#00B14F] uppercase block">
                      Deposit ({calculation.depositPercent}%)
                    </span>
                    <span className="text-sm font-mono font-black text-[#00B14F] mt-1 block">
                      {formatNaira(calculation.depositAmount)}
                    </span>
                  </div>
                  <div className="bg-[#111827] border border-gray-800/80 rounded-xl p-3">
                    <span className="text-[10px] font-bold text-gray-400 uppercase block">Balance</span>
                    <span className="text-sm font-mono font-black text-gray-200 mt-1 block">
                      {formatNaira(calculation.balanceAmount)}
                    </span>
                  </div>
                  <div className="bg-[#00B14F]/15 border border-[#00B14F] rounded-xl p-3">
                    <span className="text-[10px] font-black text-[#00B14F] uppercase block">
                      Weekly ({weeks} wks)
                    </span>
                    <span className="text-sm font-mono font-black text-white mt-1 block">
                      {formatNaira(calculation.weeklyAmount)}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#111827] border border-gray-800/90 text-[11px] text-gray-300 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#00B14F] shrink-0" />
                  <span>
                    Prefilled message includes your device, {calculation.depositPercent}% deposit, {weeks}-week schedule, and confirms your valid ID is ready.
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="max-w-2xl mx-auto space-y-3 pt-1">
                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  id="easy-buy-whatsapp-cta"
                  className="w-full inline-flex items-center justify-center gap-2.5 py-4 px-6 rounded-2xl bg-[#00B14F] hover:bg-[#009643] active:scale-98 text-black font-black text-sm sm:text-base uppercase tracking-wider transition-all shadow-lg shadow-[#00B14F]/25 cursor-pointer text-center"
                >
                  <MessageCircle className="w-5 h-5 fill-black" />
                  <span>Start an Easy Buy on WhatsApp</span>
                  <ArrowRight className="w-5 h-5 stroke-[2.5]" />
                </a>

                {onExploreStore && (
                  <button
                    type="button"
                    onClick={onExploreStore}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-gray-900 hover:bg-gray-800 text-white font-extrabold text-xs sm:text-sm border border-gray-800 transition cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4 text-[#00B14F]" />
                    <span>Browse All Devices Qualifying for Easy Buy</span>
                    <ArrowRight className="w-4 h-4 text-[#00B14F]" />
                  </button>
                )}
              </div>

              {/* Back Navigation */}
              <div className="max-w-2xl mx-auto pt-2 flex items-center justify-start">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gray-900 hover:bg-gray-800 text-gray-300 font-extrabold text-xs border border-gray-800 transition cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Plan</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
