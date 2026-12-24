import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Search, Bell, HelpCircle, Menu, LogOut, Settings, Package, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useApp } from '../../contexts/AppContext';
import { DEMO_SCHOOL_ID } from '../../lib/demo-data';

type OpenPanel = 'notifications' | 'help' | 'account' | null;

const pageNames: Record<string, string> = {
  '/dashboard': 'Overview',
  '/inventory/new': 'Add Equipment',
  '/inventory': 'Inventory',
  '/movements': 'Issue & Return',
  '/consumables': 'Consumables',
  '/maintenance': 'Maintenance',
  '/reports': 'Reports',
  '/team': 'Team',
  '/settings': 'Settings',
  '/onboarding': 'Setup',
};

interface TopNavProps {
  onMenuToggle: () => void;
  sidebarCollapsed: boolean;
}

export function TopNav({ onMenuToggle, sidebarCollapsed }: TopNavProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, userProfile, currentRole, currentSchoolId, logOut } = useAuth();
  const { addToast } = useApp();
  const [searchValue, setSearchValue] = useState('');
  const [openPanel, setOpenPanel] = useState<OpenPanel>(null);
  const controlsRef = useRef<HTMLDivElement>(null);

  const pageName = pageNames[location.pathname] ||
    (location.pathname.startsWith('/inventory/') ? 'Equipment Details' : 'LabCare');

  const pathParts = location.pathname.split('/').filter(Boolean);
  const displayName = userProfile?.displayName || currentUser?.displayName || (currentSchoolId === DEMO_SCHOOL_ID ? 'Demo visitor' : 'Account');
  const initials = displayName.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase() || '?';

  useEffect(() => {
    if (!openPanel) return;

    function handlePointerDown(event: MouseEvent) {
      if (event.target instanceof Node && !controlsRef.current?.contains(event.target)) {
        setOpenPanel(null);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpenPanel(null);
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openPanel]);

  async function handleSignOut() {
    try {
      await logOut();
      navigate('/login');
    } catch (error) {
      addToast({
        type: 'error',
        title: 'Unable to sign out',
        message: error instanceof Error ? error.message : 'Please try again.',
      });
    }
  }

  function togglePanel(panel: Exclude<OpenPanel, null>) {
    setOpenPanel(current => current === panel ? null : panel);
  }

  function goTo(path: string) {
    setOpenPanel(null);
    navigate(path);
  }

  return (
    <header className="h-[72px] bg-white border-b border-[#E8E6F0] flex items-center px-6 gap-4 sticky top-0 z-20">
      {/* Menu toggle */}
      <button
        onClick={onMenuToggle}
        className="p-2 rounded-lg text-[#77758B] hover:bg-[#F6F7FB] hover:text-[#1B1930] transition-colors lg:flex hidden"
        aria-label="Toggle sidebar"
      >
        {sidebarCollapsed ? <Menu size={18} /> : <Menu size={18} />}
      </button>
      <button
        onClick={onMenuToggle}
        className="p-2 rounded-lg text-[#77758B] hover:bg-[#F6F7FB] hover:text-[#1B1930] transition-colors lg:hidden flex"
        aria-label="Toggle menu"
      >
        <Menu size={18} />
      </button>

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 min-w-0">
        {pathParts.length > 1 && (
          <>
            <span className="text-[#A4A1B2] text-sm capitalize hidden sm:block">{pathParts[0]}</span>
            <span className="text-[#E8E6F0] hidden sm:block">/</span>
          </>
        )}
        <h1 className="text-[15px] font-semibold text-[#1B1930] truncate">{pageName}</h1>
      </div>

      {/* Search */}
      <div className="flex-1 flex justify-center max-w-[360px] mx-auto">
        <form className="relative w-full" onSubmit={e => { e.preventDefault(); navigate(`/inventory?search=${encodeURIComponent(searchValue)}`); }}>
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A4A1B2]" />
          <input
            type="search"
            value={searchValue}
            onChange={e => setSearchValue(e.target.value)}
            placeholder="Search equipment, codes, categories…"
            className="w-full h-10 pl-9 pr-4 bg-[#F6F7FB] border border-[#E8E6F0] rounded-[9px] text-sm text-[#1B1930] placeholder:text-[#A4A1B2] focus:outline-none focus:ring-2 focus:ring-[#6B4EFF]/20 focus:border-[#6B4EFF] focus:bg-white transition-all"
          />
        </form>
      </div>

      {/* Right controls */}
      <div ref={controlsRef} className="relative flex items-center gap-1 ml-auto">
        <button
          type="button"
          onClick={() => togglePanel('notifications')}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-[#77758B] hover:bg-[#F6F7FB] hover:text-[#1B1930] transition-colors relative"
          aria-label="Notifications"
          aria-expanded={openPanel === 'notifications'}
          aria-controls="topnav-popover"
        >
          <Bell size={18} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#D84C5A] rounded-full border-2 border-white" />
        </button>
        <button
          type="button"
          onClick={() => togglePanel('help')}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-[#77758B] hover:bg-[#F6F7FB] hover:text-[#1B1930] transition-colors"
          aria-label="Help"
          aria-expanded={openPanel === 'help'}
          aria-controls="topnav-popover"
        >
          <HelpCircle size={18} />
        </button>
        <button
          type="button"
          onClick={() => togglePanel('account')}
          className="ml-2 w-9 h-9 rounded-lg bg-[#6B4EFF] flex items-center justify-center cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B4EFF]"
          aria-label="Account"
          aria-expanded={openPanel === 'account'}
          aria-controls="topnav-popover"
        >
          {currentUser?.photoURL ? (
            <img src={currentUser.photoURL} alt="" className="w-full h-full rounded-lg object-cover" />
          ) : (
            <span className="text-white text-xs font-semibold">{initials}</span>
          )}
        </button>

        {openPanel && (
          <section
            id="topnav-popover"
            className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-[#E8E6F0] bg-white p-4 shadow-xl"
            aria-label={openPanel === 'notifications' ? 'Notifications' : openPanel === 'help' ? 'Quick help' : 'Account'}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1B1930]">
                {openPanel === 'notifications' ? 'Notifications' : openPanel === 'help' ? 'Quick help' : 'Account'}
              </h2>
              <button
                type="button"
                onClick={() => setOpenPanel(null)}
                className="rounded-md p-1 text-[#77758B] hover:bg-[#F6F7FB]"
                aria-label="Close panel"
              >
                <X size={16} />
              </button>
            </div>

            {openPanel === 'notifications' && (
              <div>
                <p className="text-sm font-medium text-[#1B1930]">No new notifications</p>
                <p className="mt-1 text-xs leading-5 text-[#77758B]">
                  Automatic alert delivery is not connected yet. Notification preferences are available in Settings.
                </p>
                <button
                  type="button"
                  onClick={() => goTo('/settings')}
                  className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-[#6B4EFF] hover:text-[#593CEB]"
                >
                  <Settings size={15} /> Open settings
                </button>
              </div>
            )}

            {openPanel === 'help' && (
              <div>
                <p className="text-sm text-[#1B1930]">Find equipment, track issues and returns, and review maintenance from the sidebar.</p>
                {currentSchoolId === DEMO_SCHOOL_ID && (
                  <p className="mt-2 text-xs leading-5 text-[#77758B]">You are in the read-only demo workspace; changes are disabled.</p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => goTo('/inventory')}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#F6F7FB] px-3 py-2 text-xs font-medium text-[#4C3BCB] hover:bg-[#EEECF8]"
                  >
                    <Package size={14} /> Open inventory
                  </button>
                  <button
                    type="button"
                    onClick={() => goTo('/settings')}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#F6F7FB] px-3 py-2 text-xs font-medium text-[#4C3BCB] hover:bg-[#EEECF8]"
                  >
                    <Settings size={14} /> Settings
                  </button>
                </div>
              </div>
            )}

            {openPanel === 'account' && (
              <div>
                <p className="text-sm font-medium text-[#1B1930]">{displayName}</p>
                <p className="mt-1 text-xs text-[#77758B]">
                  {currentUser?.email || (currentSchoolId === DEMO_SCHOOL_ID ? 'Read-only guest' : 'Account settings')}
                  {currentRole && ` · ${currentRole.replace('_', ' ')}`}
                </p>
                <div className="mt-3 flex flex-col gap-1 border-t border-[#E8E6F0] pt-3">
                  <button
                    type="button"
                    onClick={() => goTo('/settings')}
                    className="flex items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-[#4C3BCB] hover:bg-[#F6F7FB]"
                  >
                    <Settings size={15} /> Settings
                  </button>
                  {currentUser && (
                    <button
                      type="button"
                      onClick={() => { setOpenPanel(null); void handleSignOut(); }}
                      className="flex items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-[#D84C5A] hover:bg-[#FEF3F4]"
                    >
                      <LogOut size={15} /> Sign out
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </header>
  );
}
