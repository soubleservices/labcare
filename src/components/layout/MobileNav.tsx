import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Package, ArrowLeftRight, Wrench, MoreHorizontal } from 'lucide-react';

const mobileNavItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Overview' },
  { to: '/inventory', icon: Package, label: 'Inventory' },
  { to: '/movements', icon: ArrowLeftRight, label: 'Movements' },
  { to: '/maintenance', icon: Wrench, label: 'Maintenance' },
  { to: '/settings', icon: MoreHorizontal, label: 'More' },
];

export function MobileNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-[#E8E6F0] flex items-center justify-around px-2 z-30 lg:hidden">
      {mobileNavItems.map(({ to, icon: Icon, label }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-colors min-w-[56px]
            ${isActive ? 'text-[#6B4EFF]' : 'text-[#A4A1B2] hover:text-[#77758B]'}`
          }
        >
          {({ isActive }) => (
            <>
              <Icon size={20} />
              <span className={`text-[10px] font-medium ${isActive ? 'text-[#6B4EFF]' : ''}`}>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
