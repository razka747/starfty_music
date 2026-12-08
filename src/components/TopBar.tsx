import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  CloudDownload,
  DatabaseZap,
  Heart,
  Home,
  ListMusic,
  LogOut,
  Mic2,
  Search,
  Settings,
  Star,
  User,
} from 'lucide-react';
import type { AuthUser } from '../types/music';
import { getAccountInitial, getImageSrc } from '../utils/playerState';

interface TopBarProps {
  activeView: string;
  onGoHome: () => void;
  onOpenSearch: () => void;
  onOpenLiked: () => void;
  onOpenOffline: () => void;
  onOpenLyrics: () => void;
  isAccountActive: boolean;
  currentUser: AuthUser | null;
  onOpenAccount: () => void;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onLogout: () => void;
  onOpenTokenStats: () => void;
  onToggleQueue: () => void;
  isQueueOpen: boolean;
}

export function TopBar({
  activeView,
  onGoHome,
  onOpenSearch,
  onOpenLiked,
  onOpenOffline,
  onOpenLyrics,
  isAccountActive,
  currentUser,
  onOpenAccount,
  onOpenLogin,
  onOpenRegister,
  onLogout,
  onOpenTokenStats,
  onToggleQueue,
  isQueueOpen,
}: TopBarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [currentUser?.avatarUrl]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    if (dropdownOpen) {
      document.addEventListener('mousedown', onDocClick);
    }
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [dropdownOpen]);

  const avatarSrc = currentUser?.avatarUrl ? getImageSrc(currentUser.avatarUrl) : '';
  const initial = getAccountInitial(currentUser?.name || 'S');

  const navSections = [
    { id: 'home', label: 'Beranda', Icon: Home, onClick: onGoHome },
    { id: 'search', label: 'Search', Icon: Search, onClick: onOpenSearch },
    { id: 'liked', label: 'Favorit', Icon: Heart, onClick: onOpenLiked },
    { id: 'offline', label: 'Offline', Icon: CloudDownload, onClick: onOpenOffline },
    { id: 'lyrics', label: 'Lirik', Icon: Mic2, onClick: onOpenLyrics },
  ] as const;

  return (
    <header className="h-14 md:h-15 px-2.5 sm:px-3 md:px-4 flex items-center justify-between gap-2 sm:gap-3 md:gap-4 bg-[#040812]/80 backdrop-blur-xl shrink-0 select-none relative z-30">
      {/* Zone 1: Brand */}
      <div className="flex items-center gap-1.5 md:gap-3 shrink-0">
        <button
          type="button"
          onClick={onGoHome}
          aria-label="Starfty Home"
          className="group flex items-center gap-2 sm:gap-2.5 pr-0.5 sm:pr-1 text-[#F0F6FF] hover:text-[#93C5FD] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#60A5FA] rounded-xl min-h-[38px] sm:min-h-[40px]"
        >
          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#2563EB] via-[#3B82F6] to-[#38BDF8] flex items-center justify-center shadow-[0_4px_20px_rgba(56,189,248,0.35)] ring-1 ring-inset ring-white/25 group-hover:scale-105 transition-transform duration-150">
            <Star className="w-4 h-4 text-[#040812] fill-[#040812]" />
          </span>
          <span className="font-display font-extrabold text-[17px] tracking-tight hidden sm:inline">
            Starfty
          </span>
        </button>
      </div>

      {/* Zone 2: Primary User Navigation Sections (No search bar in navbar) */}
      <nav
        aria-label="Navigasi utama"
        className="flex-1 min-w-0 flex items-center md:justify-center gap-1 sm:gap-2 md:gap-4 lg:gap-6 overflow-x-auto no-scrollbar"
      >
        {navSections.map(({ id, label, Icon, onClick }) => {
          const isActive = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={onClick}
              aria-current={isActive ? 'page' : undefined}
              className={`relative min-h-[44px] sm:min-h-[40px] px-2 sm:px-2.5 inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold whitespace-nowrap shrink-0 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#60A5FA] ${
                isActive ? 'text-[#F0F6FF]' : 'text-[#8FA8C8] hover:text-[#F0F6FF]'
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                  isActive ? 'text-[#38BDF8]' : ''
                }`}
              />
              <span>{label}</span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-1.5 bottom-0.5 h-[2px] rounded-full bg-[#38BDF8] shadow-[0_0_8px_rgba(56,189,248,0.65)]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Admin-only Hemat Token + Queue + Profile Pill / Auth Buttons */}
      <div className="flex items-center gap-2 shrink-0">
        {currentUser?.role === 'admin' && (
          <button
            type="button"
            onClick={onOpenTokenStats}
            aria-label="Starfty token saver stats"
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#38BDF8]/10 border border-[#38BDF8]/25 text-xs font-semibold text-[#93C5FD] hover:bg-[#38BDF8]/15 hover:text-[#F0F6FF] transition-colors whitespace-nowrap shrink-0"
          >
            <DatabaseZap className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>Hemat Token</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleQueue}
          aria-label="Toggle playback queue"
          title="Queue"
          className={`w-9 h-9 rounded-full hidden md:flex items-center justify-center transition-all duration-150 ${
            isQueueOpen
              ? 'bg-[#38BDF8]/15 text-[#38BDF8] ring-1 ring-inset ring-[#38BDF8]/35'
              : 'bg-white/[0.04] text-[#8FA8C8] hover:text-[#F0F6FF] hover:bg-white/[0.09]'
          }`}
        >
          <ListMusic className="w-4 h-4" />
        </button>

        {currentUser ? (
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((o) => !o)}
              aria-label={`Menu akun ${currentUser.name}`}
              aria-expanded={dropdownOpen}
              className={`h-10 md:h-9 pl-1 pr-1 sm:pr-2.5 rounded-full flex items-center gap-2 transition-all duration-150 ${
                isAccountActive
                  ? 'bg-[#38BDF8]/15 ring-1 ring-[#38BDF8]/50 text-[#F0F6FF]'
                  : 'bg-white/[0.05] hover:bg-white/[0.1] ring-1 ring-white/[0.08] text-[#F0F6FF]'
              }`}
            >
              {avatarSrc && !avatarFailed ? (
                <img
                  src={avatarSrc}
                  alt={currentUser.name}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-8 h-8 md:w-7 md:h-7 rounded-full object-cover bg-[#172B52]"
                />
              ) : (
                <span className="w-8 h-8 md:w-7 md:h-7 rounded-full bg-gradient-to-br from-[#3B82F6] to-[#38BDF8] text-[#040812] font-display font-bold text-xs flex items-center justify-center">
                  {initial}
                </span>
              )}
              <span className="hidden sm:inline text-xs font-semibold max-w-[110px] truncate">
                {currentUser.name}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#8FA8C8] hidden sm:inline" />
            </button>

            {dropdownOpen && (
              <div
                role="menu"
                className="absolute right-0 top-11 z-50 w-56 rounded-2xl lunar-glass py-1.5"
              >
                <div className="px-3.5 py-2.5 border-b border-white/[0.07]">
                  <p className="text-xs font-semibold text-[#F0F6FF] truncate">{currentUser.name}</p>
                  <p className="text-[11px] text-[#8FA8C8] truncate">{currentUser.handle}</p>
                </div>
                <div className="p-1 space-y-0.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setDropdownOpen(false);
                      onOpenAccount();
                    }}
                    className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-[#DCE9FB] hover:bg-white/[0.07] flex items-center gap-2.5 transition-colors"
                  >
                    <User className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <span>Profil &amp; Akun</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setDropdownOpen(false);
                      onOpenAccount();
                    }}
                    className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-[#DCE9FB] hover:bg-white/[0.07] flex items-center gap-2.5 transition-colors"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#60A5FA]" />
                    <span>Pengaturan</span>
                  </button>
                </div>
                <div className="my-1 border-t border-white/[0.07]" />
                <div className="p-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setDropdownOpen(false);
                      onLogout();
                    }}
                    className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-rose-300 hover:bg-rose-500/15 flex items-center gap-2.5 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Keluar</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenRegister}
              className="hidden sm:inline-flex min-h-[36px] px-3 items-center justify-center rounded-full text-xs font-semibold text-[#9FB8D9] hover:text-[#F0F6FF] hover:bg-white/[0.05] transition-colors whitespace-nowrap"
            >
              Register
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="min-h-[38px] md:min-h-[36px] px-3 sm:px-4 rounded-full bg-[#F0F6FF] hover:bg-white text-[#040812] text-xs font-bold shadow-[0_4px_16px_rgba(240,246,255,0.18)] transition-all active:scale-95 whitespace-nowrap"
            >
              Masuk
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
