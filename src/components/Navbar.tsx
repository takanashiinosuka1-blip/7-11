import React from 'react';
import {
  MapPin,
  ShoppingBag,
  RefreshCw,
  Bike,
  Flame,
  Lock,
  Unlock,
  Server,
  Store,
} from 'lucide-react';
import {
  DeliveryAddress,
  Branch,
  DeliverySchedule,
  BranchLockEvaluation,
} from '../utils/inventory.ts';

interface NavbarProps {
  currentAddress: DeliveryAddress;
  currentBranch: Branch;
  currentBranchLock?: BranchLockEvaluation;
  branchDistanceKm: number;
  deliverySchedule: DeliverySchedule;
  activeOrdersCount: number;
  cartCount: number;
  cartTotal: number;
  allMemberPoints: number;
  mStampCount: number;
  activeView: 'shop' | 'promotions' | 'inventory' | 'orders' | 'audit';
  setActiveView: (view: 'shop' | 'promotions' | 'inventory' | 'orders' | 'audit') => void;
  appMode: 'storefront' | 'backend_api';
  onToggleAppMode: () => void;
  apiLogCount: number;
  latestApiStatus?: number;
  onOpenAddressModal: () => void;
  onOpenCartDrawer: () => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentAddress,
  currentBranch,
  currentBranchLock,
  activeOrdersCount,
  cartCount,
  cartTotal,
  allMemberPoints,
  mStampCount,
  activeView,
  setActiveView,
  appMode,
  onToggleAppMode,
  apiLogCount,
  latestApiStatus,
  onOpenAddressModal,
  onOpenCartDrawer,
}) => {
  const isLocked = currentBranchLock?.isLocked ?? false;
  const isBackendMode = appMode === 'backend_api';

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      {/* Skip Link for Keyboard Accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-slate-900 focus:text-white focus:rounded-lg focus:text-xs focus:font-bold"
      >
        ข้ามไปยังเนื้อหาหลัก
      </a>

      {/* 7-Eleven Tricolor Top Bar */}
      <div className="h-1.5 w-full flex">
        <div className="h-full w-1/3 bg-[#059669]" />
        <div className="h-full w-1/3 bg-[#DC2626]" />
        <div className="h-full w-1/3 bg-[#EA580C]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5">
        <div className="flex items-center justify-between gap-2.5">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              if (isBackendMode) onToggleAppMode();
              setActiveView('shop');
            }}
            className="flex items-center gap-2 text-left shrink-0 cursor-pointer"
            aria-label="ไปที่หน้าหลัก 7-Delivery"
          >
            <div className="w-9 h-9 rounded-lg bg-[#059669] flex items-center justify-center font-bold text-white">
              <span className="text-lg tracking-tighter text-amber-300">7</span>
            </div>
            <span className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight whitespace-nowrap">
              7-DELIVERY
            </span>
          </button>

          {/* Location & Branch Selector */}
          <button
            type="button"
            onClick={onOpenAddressModal}
            aria-label="เลือกที่อยู่จัดส่งและสาขา"
            className="taste-btn hidden sm:flex items-center gap-2 py-2 px-3 bg-slate-100 hover:bg-slate-200/80 rounded-lg text-left max-w-[220px] xl:max-w-[300px] min-w-0 shrink truncate"
          >
            <MapPin className="w-4 h-4 text-[#059669] shrink-0" />
            <div className="truncate text-xs">
              <span className="font-bold text-slate-900">{currentAddress.label}: </span>
              <span className="text-slate-700">{currentAddress.street}</span>
              <span className="mx-1 text-slate-400">·</span>
              <span
                className={`font-bold inline-flex items-center gap-0.5 tabular-nums ${
                  isLocked ? 'text-rose-700' : 'text-[#059669]'
                }`}
              >
                {isLocked ? (
                  <Lock className="w-3 h-3 inline" />
                ) : (
                  <Unlock className="w-3 h-3 inline" />
                )}
                {currentBranch.activeOrders ?? 0}/{currentBranch.maxOrderCapacity ?? 70}
              </span>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                if (isBackendMode) onToggleAppMode();
                setActiveView('shop');
              }}
              className={`px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                !isBackendMode && activeView === 'shop'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              หน้าร้าน
            </button>
            <button
              type="button"
              onClick={() => {
                if (isBackendMode) onToggleAppMode();
                setActiveView('promotions');
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                !isBackendMode && activeView === 'promotions'
                  ? 'bg-[#EA580C] text-white'
                  : 'text-[#C2410C] hover:bg-orange-50'
              }`}
            >
              <Flame className="w-3.5 h-3.5 fill-current shrink-0" />
              <span>โปรโมชั่น</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (isBackendMode) onToggleAppMode();
                setActiveView('inventory');
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                !isBackendMode && activeView === 'inventory'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#059669] shrink-0" />
              <span>ล็อคสาขา & สต๊อก</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (isBackendMode) onToggleAppMode();
                setActiveView('orders');
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                !isBackendMode && activeView === 'orders'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <Bike className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
              <span>ส่งของ ({activeOrdersCount})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (isBackendMode) onToggleAppMode();
                setActiveView('audit');
              }}
              className={`px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                !isBackendMode && activeView === 'audit'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              สรุประบบ
            </button>
          </nav>

          {/* Storefront <-> Backend REST API Mode Switch + Member Points & Cart */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Mode Switch Button */}
            <button
              type="button"
              onClick={onToggleAppMode}
              aria-pressed={isBackendMode}
              aria-label={
                isBackendMode
                  ? 'สลับกลับโหมดหน้าร้าน 7-Delivery'
                  : 'สลับโหมดดูหลังบ้าน REST API'
              }
              className={`taste-btn flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-extrabold border transition-colors whitespace-nowrap ${
                isBackendMode
                  ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                  : 'bg-slate-100 text-slate-900 border-slate-300 hover:bg-slate-200'
              }`}
            >
              {isBackendMode ? (
                <>
                  <Store className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>โหมดหน้าร้าน</span>
                </>
              ) : (
                <>
                  <Server className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                  <span>หลังบ้าน REST API</span>
                  {latestApiStatus !== undefined && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold tabular-nums ${
                        latestApiStatus >= 400
                          ? 'bg-[#DC2626] text-white'
                          : 'bg-[#059669] text-white'
                      }`}
                    >
                      {latestApiStatus}
                    </span>
                  )}
                  <span className="hidden xl:inline text-[10px] font-bold text-slate-500 tabular-nums">
                    ({apiLogCount})
                  </span>
                </>
              )}
            </button>

            <div className="hidden xl:flex items-center gap-2 text-xs text-slate-700 pl-1">
              <span className="font-bold text-[#059669] tabular-nums">
                {allMemberPoints.toLocaleString()} แต้ม
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-bold text-[#C2410C] tabular-nums">
                {mStampCount} แสตมป์
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenCartDrawer}
              aria-label={`เปิดตะกร้าสินค้า ${cartCount} รายการ รวม ${cartTotal} บาท`}
              className="taste-btn relative flex items-center gap-1.5 px-3 py-2 bg-[#059669] hover:bg-[#047857] text-white rounded-lg"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="text-xs font-bold tabular-nums">฿{cartTotal.toLocaleString()}</span>
              {cartCount > 0 && (
                <span className="bg-[#DC2626] text-white font-bold text-[11px] px-1.5 py-0.5 rounded-md min-w-5 text-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Location & Branch Selector */}
        <button
          type="button"
          onClick={onOpenAddressModal}
          aria-label="เลือกที่อยู่จัดส่งและสาขาบนมือถือ"
          className="sm:hidden w-full mt-2 flex items-center justify-between gap-2 py-1.5 px-2.5 bg-slate-100 rounded-lg text-left text-[11px]"
        >
          <span className="flex items-center gap-1.5 min-w-0 truncate">
            <MapPin className="w-3.5 h-3.5 text-[#059669] shrink-0" />
            <span className="font-bold text-slate-900 truncate">
              {currentAddress.label}: {currentAddress.street}
            </span>
          </span>
          <span
            className={`font-bold shrink-0 tabular-nums ${
              isLocked ? 'text-rose-700' : 'text-[#059669]'
            }`}
          >
            {currentBranch.activeOrders ?? 0}/{currentBranch.maxOrderCapacity ?? 70}
          </span>
        </button>

        {/* Mobile Responsive Navigation Bar */}
        <nav className="grid grid-cols-5 lg:hidden gap-1.5 mt-2.5 pt-2 border-t border-slate-100 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => {
              if (isBackendMode) onToggleAppMode();
              setActiveView('shop');
            }}
            className={`py-2 px-1 rounded-lg text-center truncate ${
              !isBackendMode && activeView === 'shop'
                ? 'bg-[#059669] text-white'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            หน้าร้าน
          </button>
          <button
            type="button"
            onClick={() => {
              if (isBackendMode) onToggleAppMode();
              setActiveView('promotions');
            }}
            className={`py-2 px-1 rounded-lg text-center truncate ${
              !isBackendMode && activeView === 'promotions'
                ? 'bg-[#EA580C] text-white'
                : 'bg-orange-50 text-[#C2410C]'
            }`}
          >
            โปรฯ
          </button>
          <button
            type="button"
            onClick={() => {
              if (isBackendMode) onToggleAppMode();
              setActiveView('inventory');
            }}
            className={`py-2 px-1 rounded-lg text-center truncate ${
              !isBackendMode && activeView === 'inventory'
                ? 'bg-[#059669] text-white'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            ล็อคสาขา
          </button>
          <button
            type="button"
            onClick={() => {
              if (isBackendMode) onToggleAppMode();
              setActiveView('orders');
            }}
            className={`py-2 px-1 rounded-lg text-center truncate ${
              !isBackendMode && activeView === 'orders'
                ? 'bg-[#059669] text-white'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            ส่ง ({activeOrdersCount})
          </button>
          <button
            type="button"
            onClick={onToggleAppMode}
            className={`py-2 px-1 rounded-lg text-center truncate font-extrabold ${
              isBackendMode
                ? 'bg-slate-900 text-white'
                : 'bg-slate-200 text-slate-900'
            }`}
          >
            {isBackendMode ? 'กลับร้าน' : 'API'}
          </button>
        </nav>
      </div>
    </header>
  );
};
