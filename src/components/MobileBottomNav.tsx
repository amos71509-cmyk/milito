import React from "react";
import { Home, ShoppingBag, Wallet, Car, User } from "lucide-react";

export type MobileNavTab = "home" | "shop" | "easy-buy" | "cars" | "account";

interface MobileBottomNavProps {
  activeTab: MobileNavTab;
  onNavigateHome: () => void;
  onNavigateShop: () => void;
  onNavigateEasyBuy: () => void;
  onNavigateCars: () => void;
  onOpenAccount: () => void;
}

export default function MobileBottomNav({
  activeTab,
  onNavigateHome,
  onNavigateShop,
  onNavigateEasyBuy,
  onNavigateCars,
  onOpenAccount,
}: MobileBottomNavProps) {
  const navItems: Array<{
    id: MobileNavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    onClick: () => void;
    isCenterHighlight?: boolean;
  }> = [
    {
      id: "home",
      label: "Home",
      icon: Home,
      onClick: onNavigateHome,
    },
    {
      id: "shop",
      label: "Shop",
      icon: ShoppingBag,
      onClick: onNavigateShop,
    },
    {
      id: "easy-buy",
      label: "EasyBuy",
      icon: Wallet,
      onClick: onNavigateEasyBuy,
      isCenterHighlight: true,
    },
    {
      id: "cars",
      label: "Cars",
      icon: Car,
      onClick: onNavigateCars,
    },
    {
      id: "account",
      label: "Account",
      icon: User,
      onClick: onOpenAccount,
    },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-[#FCFBF8]/95 backdrop-blur-xl border-t border-gray-200/90 shadow-[0_-6px_28px_rgba(0,0,0,0.06)] pb-[max(0.35rem,env(safe-area-inset-bottom,0px))]"
    >
      <div className="grid grid-cols-5 h-16 items-center px-1.5 max-w-lg mx-auto">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.icon;

          if (item.isCenterHighlight) {
            return (
              <button
                key={item.id}
                onClick={item.onClick}
                type="button"
                aria-label="EasyBuy"
                aria-current={isActive ? "page" : undefined}
                className="flex flex-col items-center justify-center relative w-full h-full cursor-pointer select-none group focus:outline-none py-1"
              >
                <div
                  className={`px-3.5 py-1.5 rounded-2xl flex flex-col items-center justify-center transition-all duration-200 shadow-md active:scale-95 ${
                    isActive
                      ? "bg-[#08632D] text-white shadow-[#08632D]/30"
                      : "bg-[#00B14F] text-[#1A2025] shadow-[#00B14F]/25 group-hover:brightness-105"
                  }`}
                >
                  <Icon className="w-5 h-5 stroke-[2.2]" />
                  <span
                    className={`text-[10px] mt-0.5 tracking-tight leading-none font-extrabold ${
                      isActive ? "text-white" : "text-[#1A2025]"
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
              </button>
            );
          }

          return (
            <button
              key={item.id}
              onClick={item.onClick}
              type="button"
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              className={`flex flex-col items-center justify-center py-1 relative w-full h-full cursor-pointer select-none transition-all duration-200 active:scale-95 focus:outline-none ${
                isActive ? "text-[#00B14F]" : "text-gray-500 hover:text-gray-900"
              }`}
            >
              {/* Active top indicator line */}
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-1 rounded-full bg-[#00B14F]" />
              )}

              {/* Icon Container */}
              <div className="relative flex items-center justify-center mt-0.5">
                <Icon
                  className={`w-5 h-5 transition-transform duration-200 ${
                    isActive ? "stroke-[2.4] scale-110" : "stroke-[1.9]"
                  }`}
                />
              </div>

              {/* Text Label */}
              <span
                className={`text-[10px] mt-1 tracking-tight leading-none ${
                  isActive ? "font-extrabold text-[#00B14F]" : "font-semibold text-gray-500"
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
