import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopNav } from './TopNav';
import { ToastContainer } from '../ui/Toast';
import { MobileNav } from './MobileNav';

export function AppLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const toggle = () => {
    if (window.innerWidth >= 1024) {
      setSidebarCollapsed(prev => !prev);
    } else {
      setMobileSidebarOpen(prev => !prev);
    }
  };

  const sidebarWidth = sidebarCollapsed ? 76 : 248;

  return (
    <div className="min-h-screen bg-[#F6F7FB] flex">
      {/* Desktop sidebar */}
      <div className="hidden lg:block" style={{ width: sidebarWidth, flexShrink: 0 }}>
        <Sidebar collapsed={sidebarCollapsed} />
      </div>

      {/* Mobile sidebar overlay */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileSidebarOpen(false)} />
          <div className="absolute left-0 top-0 h-full">
            <Sidebar collapsed={false} />
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <TopNav onMenuToggle={toggle} sidebarCollapsed={sidebarCollapsed} />
        <main className="flex-1 p-6 lg:p-8 overflow-auto pb-20 lg:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom nav */}
      <MobileNav />
      <ToastContainer />
    </div>
  );
}
