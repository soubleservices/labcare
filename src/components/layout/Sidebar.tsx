import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Package, ArrowLeftRight, Beaker,
  Wrench, BarChart3, Users, Settings,
  LogOut
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSchool } from '../../lib/hooks';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Overview' },
  { to: '/inventory', icon: Package, label: 'Inventory' },
  { to: '/movements', icon: ArrowLeftRight, label: 'Issue & Return' },
  { to: '/consumables', icon: Beaker, label: 'Consumables' },
  { to: '/maintenance', icon: Wrench, label: 'Maintenance' },
  { to: '/reports', icon: BarChart3, label: 'Reports' },
];

const bottomNavItems = [
  { to: '/team', icon: Users, label: 'Team' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

interface SidebarProps {
  collapsed?: boolean;
}

export function Sidebar({ collapsed = false }: SidebarProps) {
  const { currentUser, userProfile, logOut, currentSchoolId, currentRole } = useAuth();
  const { school } = useSchool(currentSchoolId);
  const navigate = useNavigate();
  const isDemo = currentSchoolId === 'demo-school-greenfield';

  const handleLogout = async () => {
    await logOut();
    navigate('/login');
  };

  const displayName = userProfile?.displayName || currentUser?.displayName || currentUser?.email || (isDemo ? 'Demo visitor' : 'User');
  const initials = displayName.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase();

  return (
    <aside
      className="h-screen flex flex-col bg-[#13102A] fixed left-0 top-0 z-30 transition-all duration-300"
      style={{ width: collapsed ? '76px' : '248px' }}
    >
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-white/5">
        <div className="w-9 h-9 rounded-xl bg-white overflow-hidden flex-shrink-0">
          <img src="/logo.jpeg" alt="" className="h-full w-full object-cover" />
        </div>
        {!collapsed && (
          <div>
            <p className="text-white font-bold text-[15px] leading-tight tracking-wide">LABCARE</p>
            <p className="text-[#6B5B9E] text-[10px] font-medium tracking-widest uppercase">by <a href="https://souel.in" target="_blank" rel="noopener noreferrer" className="hover:text-white focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#A99AFF]">Souel</a></p>
          </div>
        )}
      </div>

      {/* Demo badge */}
      {isDemo && !collapsed && (
        <div className="mx-3 mt-3 px-3 py-1.5 bg-[#D88A1D]/20 rounded-lg flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-[#D88A1D] animate-pulse" />
          <span className="text-[#D88A1D] text-xs font-medium">Demo Workspace</span>
        </div>
      )}

      {/* Nav label */}
      {!collapsed && (
        <p className="px-5 pt-6 pb-2 text-[10px] font-semibold text-[#4B4568] uppercase tracking-widest">Main</p>
      )}

      {/* Main nav */}
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 h-11 px-3.5 rounded-lg transition-all duration-150 group relative
              ${isActive
                ? 'bg-[#211B3B] text-white'
                : 'text-[#B9B4CD] hover:bg-[#1A1535] hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 bg-[#A99AFF] rounded-r-full" />
                )}
                <Icon
                  size={18}
                  className={`flex-shrink-0 transition-colors ${isActive ? 'text-[#A99AFF]' : 'text-[#6B6485] group-hover:text-[#B9B4CD]'}`}
                />
                {!collapsed && (
                  <span className="text-sm font-medium">{label}</span>
                )}
                {collapsed && (
                  <div className="absolute left-full ml-3 px-2 py-1 bg-[#211B3B] text-white text-xs rounded-lg whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 shadow-lg">
                    {label}
                  </div>
                )}
              </>
            )}
          </NavLink>
        ))}

        {/* Divider */}
        <div className="my-3 border-t border-white/5" />
        {!collapsed && (
          <p className="px-2 pb-2 text-[10px] font-semibold text-[#4B4568] uppercase tracking-widest">Workspace</p>
        )}

        {bottomNavItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 h-11 px-3.5 rounded-lg transition-all duration-150 group relative
              ${isActive
                ? 'bg-[#211B3B] text-white'
                : 'text-[#B9B4CD] hover:bg-[#1A1535] hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 bg-[#A99AFF] rounded-r-full" />
                )}
                <Icon
                  size={18}
                  className={`flex-shrink-0 ${isActive ? 'text-[#A99AFF]' : 'text-[#6B6485] group-hover:text-[#B9B4CD]'}`}
                />
                {!collapsed && <span className="text-sm font-medium">{label}</span>}
                {collapsed && (
                  <div className="absolute left-full ml-3 px-2 py-1 bg-[#211B3B] text-white text-xs rounded-lg whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 shadow-lg">
                    {label}
                  </div>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User area */}
      <div className="border-t border-white/5 p-3">
        {!collapsed && school && (
          <div className="px-2 pb-3">
            <p className="text-[10px] uppercase tracking-widest text-[#6B6485]">Workspace</p>
            <p className="mt-1 truncate text-xs font-medium text-[#B9B4CD]" title={school.name}>{school.name}</p>
          </div>
        )}
        {!collapsed ? (
          <div className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-[#1A1535] group transition-colors">
            <div className="w-8 h-8 rounded-lg bg-[#6B4EFF] flex items-center justify-center flex-shrink-0">
              {currentUser?.photoURL ? (
                <img src={currentUser.photoURL} alt="" className="w-full h-full rounded-lg object-cover" />
              ) : (
                <span className="text-white text-xs font-semibold">{initials}</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-medium truncate">{displayName}</p>
              <p className="text-[#6B6485] text-[11px] truncate">{currentRole?.replace('_', ' ') || currentUser?.email || ''}</p>
            </div>
            <button
              onClick={handleLogout}
              className="opacity-0 group-hover:opacity-100 text-[#6B6485] hover:text-[#D84C5A] transition-all"
              aria-label="Sign out"
            >
              <LogOut size={15} />
            </button>
          </div>
        ) : (
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center h-10 rounded-lg text-[#6B6485] hover:text-[#D84C5A] hover:bg-[#1A1535] transition-all"
            aria-label="Sign out"
          >
            <LogOut size={16} />
          </button>
        )}
      </div>
    </aside>
  );
}
