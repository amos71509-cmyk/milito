import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ShieldCheck,
  MapPin,
  Gauge,
  Calendar,
  Car,
  FileCheck2,
} from "lucide-react";
import { useReducedMotion } from "motion/react";
import { Product } from "../types";
import { ResolvedCarsHeroSlide } from "../context/CarsShowroomContext";

interface CarsHeroCarouselProps {
  slides: ResolvedCarsHeroSlide[];
  onOpenDetails: (vehicle: Product) => void;
  onScrollToInventory: () => void;
  onScrollToRequestCar: () => void;
}

const nairaFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const formatNaira = (amount: number) =>
  nairaFormatter.format(Number(amount) || 0);

const AUTO_ADVANCE_INTERVAL_MS = 4000;

export default function CarsHeroCarousel({
  slides,
  onOpenDetails,
  onScrollToInventory,
  onScrollToRequestCar,
}: CarsHeroCarouselProps) {
  const shouldReduceMotion = useReducedMotion();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [touchDeltaX, setTouchDeltaX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);

  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const isHorizontalSwipeRef = useRef<boolean | null>(null);
  const resumeTimerRef = useRef<number | null>(null);

  const slideCount = slides.length;

  // Keep currentIndex within bounds if slides change dynamically
  useEffect(() => {
    if (slideCount === 0) {
      setCurrentIndex(0);
    } else if (currentIndex >= slideCount) {
      setCurrentIndex(0);
    }
  }, [slideCount, currentIndex]);

  const goToSlide = useCallback(
    (index: number) => {
      if (slideCount <= 1) return;
      const next = ((index % slideCount) + slideCount) % slideCount;
      setCurrentIndex(next);
    },
    [slideCount]
  );

  const handleNext = useCallback(() => {
    if (slideCount <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % slideCount);
  }, [slideCount]);

  const handlePrev = useCallback(() => {
    if (slideCount <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + slideCount) % slideCount);
  }, [slideCount]);

  const pauseTemporarilyAndResume = useCallback(() => {
    setIsPaused(true);
    if (resumeTimerRef.current) {
      window.clearTimeout(resumeTimerRef.current);
    }
    resumeTimerRef.current = window.setTimeout(() => {
      setIsPaused(false);
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) {
        window.clearTimeout(resumeTimerRef.current);
      }
    };
  }, []);

  // Automatic advance every 4 seconds when not paused and reduced motion is not preferred
  useEffect(() => {
    if (slideCount <= 1 || isPaused || isSwiping || shouldReduceMotion) {
      return;
    }
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slideCount);
    }, AUTO_ADVANCE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [slideCount, isPaused, isSwiping, shouldReduceMotion]);

  // Touch swipe handlers for mobile & tablet
  const handleTouchStart = (e: React.TouchEvent) => {
    if (slideCount <= 1) return;
    const touch = e.touches[0];
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
    isHorizontalSwipeRef.current = null;
    setIsSwiping(true);
    setIsPaused(true);
    setTouchDeltaX(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (
      !isSwiping ||
      touchStartXRef.current === null ||
      touchStartYRef.current === null
    ) {
      return;
    }
    const touch = e.touches[0];
    const dx = touch.clientX - touchStartXRef.current;
    const dy = touch.clientY - touchStartYRef.current;

    if (isHorizontalSwipeRef.current === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      isHorizontalSwipeRef.current = Math.abs(dx) > Math.abs(dy);
    }

    if (isHorizontalSwipeRef.current) {
      setTouchDeltaX(dx);
    }
  };

  const handleTouchEnd = () => {
    if (!isSwiping) return;
    const threshold = 45;
    if (isHorizontalSwipeRef.current && Math.abs(touchDeltaX) >= threshold) {
      if (touchDeltaX < 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    isHorizontalSwipeRef.current = null;
    setTouchDeltaX(0);
    setIsSwiping(false);
    pauseTemporarilyAndResume();
  };

  // Keyboard accessibility
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (slideCount <= 1) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      handlePrev();
      pauseTemporarilyAndResume();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      handleNext();
      pauseTemporarilyAndResume();
    }
  };

  // Static fallback when no hero slides are configured
  if (slideCount === 0) {
    return (
      <section
        aria-label="MILITO Automobile Showroom Introduction"
        className="relative w-full bg-[#0C1117] text-white overflow-hidden border-b border-white/10"
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(0,177,79,0.14),transparent_65%)] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-20 relative z-10">
          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#00B14F]/15 border border-[#00B14F]/35 text-[#00B14F] text-xs font-extrabold uppercase tracking-widest">
              <ShieldCheck className="w-4 h-4" />
              <span>MILITO Automobile Showroom</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-[1.08]">
              Verified Foreign Used &amp; Local Automobiles.
            </h1>
            <p className="text-sm sm:text-base text-gray-300 leading-relaxed max-w-2xl">
              Explore clean-title vehicles inspected by our automotive team with complete Nigeria Customs duty documentation and nationwide delivery, or request a custom import tailored to your specification.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onScrollToInventory}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-[#00B14F] hover:bg-[#00c859] text-black font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg shadow-[#00B14F]/25 transition-all cursor-pointer"
              >
                <span>Browse Available Cars</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </button>
              <button
                type="button"
                onClick={onScrollToRequestCar}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs sm:text-sm transition-all cursor-pointer"
              >
                <Car className="w-4 h-4 text-[#00B14F]" />
                <span>Request a Car</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="MILITO Featured Automobile Showroom Hero Carousel"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative w-full bg-[#0C1117] text-white overflow-hidden select-none focus:outline-none border-b border-white/10"
    >
      {/* Ambient Showroom Stage Lighting */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_72%_45%,rgba(0,177,79,0.16),transparent_60%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-[0.025] pointer-events-none" />

      {/* Horizontal Sliding Track */}
      <div
        className="w-full overflow-hidden"
        aria-live={isPaused ? "polite" : "off"}
      >
        <div
          className={`flex w-full ${
            isSwiping || shouldReduceMotion
              ? "transition-none"
              : "transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          }`}
          style={{
            transform: `translate3d(calc(-${currentIndex * 100}% + ${
              isSwiping ? touchDeltaX : 0
            }px), 0, 0)`,
          }}
        >
          {slides.map((item, idx) => {
            const { vehicle, imageUrl, headline, supportingText, ctaText } =
              item;
            const isCurrent = idx === currentIndex;

            return (
              <div
                key={item.slide.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${idx + 1} of ${slideCount}: ${headline}`}
                aria-hidden={!isCurrent}
                className="w-full shrink-0"
              >
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-12 sm:py-10 lg:py-14">
                  {/* =========================================================
                      DESKTOP & TABLET LAYOUT (lg+):
                      Headline, short supporting text & CTA on left,
                      Large realistic vehicle photograph occupying right side.
                      MOBILE LAYOUT (<lg):
                      Large, beautifully composed vehicle image with readable
                      text and a prominent CTA in an uncluttered showroom card.
                     ========================================================= */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-center">
                    {/* RIGHT ON DESKTOP / TOP ON MOBILE: Large Vehicle Photograph */}
                    <div className="lg:col-span-7 lg:order-2">
                      <div
                        onClick={() => onOpenDetails(vehicle)}
                        className="group relative w-full aspect-[16/10] sm:aspect-[16/9] rounded-2xl sm:rounded-3xl overflow-hidden bg-[#141C25] border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.55)] cursor-pointer"
                      >
                        <img
                          src={imageUrl}
                          alt={headline}
                          loading={idx === 0 ? "eager" : "lazy"}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-700"
                        />

                        {/* Subtle bottom gradient for clean badge contrast */}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0C1117]/80 via-transparent to-black/20 pointer-events-none" />

                        {/* Top-left condition & verification badge */}
                        <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex flex-wrap items-center gap-2">
                          <span className="px-3 py-1 rounded-full bg-[#00B14F] text-black text-[10px] sm:text-xs font-black uppercase tracking-wider shadow-md">
                            {vehicle.condition || "Foreign Used"}
                          </span>
                          {vehicle.year && (
                            <span className="px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-white text-[10px] sm:text-xs font-extrabold border border-white/15">
                              {vehicle.year}
                            </span>
                          )}
                        </div>

                        {/* Bottom-right Price Tag Pill on image */}
                        {vehicle.price > 0 && (
                          <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 px-3.5 py-1.5 rounded-xl bg-black/80 backdrop-blur-md border border-white/15 text-right shadow-lg">
                            <span className="block text-[9px] uppercase tracking-wider text-gray-300 font-bold">
                              Showroom Price
                            </span>
                            <span className="text-sm sm:text-lg font-black text-[#00B14F] tabular-nums">
                              {formatNaira(vehicle.price)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* LEFT ON DESKTOP / BOTTOM ON MOBILE: Headline, Supporting Copy, Key Specs & CTA */}
                    <div className="lg:col-span-5 lg:order-1 space-y-3.5 sm:space-y-5 text-left">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00B14F]/15 border border-[#00B14F]/35 text-[#00B14F] text-[10px] sm:text-xs font-extrabold uppercase tracking-widest">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>MILITO AUTOMOBILE SHOWROOM</span>
                      </div>

                      <h1 className="text-2xl sm:text-4xl lg:text-[2.65rem] font-black tracking-tight text-white leading-[1.1] line-clamp-2">
                        {headline}
                      </h1>

                      <p className="text-xs sm:text-sm lg:text-base text-gray-300 leading-relaxed line-clamp-2 sm:line-clamp-3 font-medium">
                        {supportingText}
                      </p>

                      {/* Compact Key Vehicle Metadata Pills */}
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        {vehicle.transmission && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.07] border border-white/10 text-gray-200 text-[11px] font-bold">
                            <Gauge className="w-3.5 h-3.5 text-[#00B14F]" />
                            <span>{vehicle.transmission}</span>
                          </span>
                        )}
                        {vehicle.mileage && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.07] border border-white/10 text-gray-200 text-[11px] font-bold">
                            <Calendar className="w-3.5 h-3.5 text-[#00B14F]" />
                            <span>{vehicle.mileage}</span>
                          </span>
                        )}
                        {vehicle.location && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.07] border border-white/10 text-gray-200 text-[11px] font-bold">
                            <MapPin className="w-3.5 h-3.5 text-[#00B14F]" />
                            <span>{vehicle.location}</span>
                          </span>
                        )}
                        {vehicle.documentation && (
                          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.07] border border-white/10 text-gray-200 text-[11px] font-bold">
                            <FileCheck2 className="w-3.5 h-3.5 text-[#00B14F]" />
                            <span>Verified Customs Papers</span>
                          </span>
                        )}
                      </div>

                      {/* Primary CTA Button */}
                      <div className="pt-1 sm:pt-2 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onOpenDetails(vehicle)}
                          tabIndex={isCurrent ? 0 : -1}
                          className="inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-3 sm:py-3.5 rounded-2xl bg-[#00B14F] hover:bg-[#00c859] active:scale-[0.98] text-black font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_8px_24px_rgba(0,177,79,0.28)] transition-all cursor-pointer"
                        >
                          <span>{ctaText}</span>
                          <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Navigation Arrows & Pagination Dots Bar */}
      {slideCount > 1 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-4 sm:pb-6 flex items-center justify-between gap-4 relative z-20 -mt-6 sm:-mt-4">
          {/* Pagination Dots */}
          <div
            role="tablist"
            aria-label="Hero carousel slides"
            className="flex items-center gap-2"
          >
            {slides.map((item, idx) => {
              const isActive = idx === currentIndex;
              return (
                <button
                  key={item.slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Go to slide ${idx + 1}: ${item.headline}`}
                  onClick={() => {
                    goToSlide(idx);
                    pauseTemporarilyAndResume();
                  }}
                  className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                    isActive
                      ? "w-8 bg-[#00B14F] shadow-[0_0_10px_rgba(0,177,79,0.6)]"
                      : "w-2.5 bg-white/30 hover:bg-white/60"
                  }`}
                />
              );
            })}
          </div>

          {/* Left / Right Manual Navigation Arrows */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous vehicle slide"
              onClick={() => {
                handlePrev();
                pauseTemporarilyAndResume();
              }}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <button
              type="button"
              aria-label="Next vehicle slide"
              onClick={() => {
                handleNext();
                pauseTemporarilyAndResume();
              }}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
