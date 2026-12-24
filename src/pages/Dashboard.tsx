import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Boxes, Activity, AlertTriangle, Wrench,
  PackagePlus, ArrowRight, Package,
  RotateCcw, PlusCircle, Settings2,
  ClipboardList,
} from 'lucide-react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
} from 'recharts';
import { format, formatDistanceToNow } from 'date-fns';
import { useAuth } from '../contexts/AuthContext';
import { useInventory, useMovements, useMaintenance, useAuditLogs, useIsDemo } from '../lib/hooks';
import { StatCard } from '../components/ui/StatCard';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';

const CATEGORY_COLORS: Record<string, string> = {
  Electronics: '#6B4EFF',
  Robotics: '#4387D8',
  Tools: '#16866A',
  'Science Equipment': '#D88A1D',
  'Safety Equipment': '#D84C5A',
  Consumables: '#A99AFF',
  Computers: '#77758B',
  Other: '#E8E6F0',
};

function toDate(ts: any): Date {
  if (!ts) return new Date(0);
  if (ts?.toDate) return ts.toDate();
  if (ts instanceof Date) return ts;
  return new Date(ts);
}

function ActionIcon({ action }: { action: string }) {
  const map: Record<string, { icon: ReactNode; bg: string; color: string }> = {
    ITEM_ADDED: { icon: <PlusCircle size={14} />, bg: '#E7F6EF', color: '#16866A' },
    ITEM_ISSUED: { icon: <Activity size={14} />, bg: '#EAF3FF', color: '#4387D8' },
    ITEM_RETURNED: { icon: <RotateCcw size={14} />, bg: '#EDE9FF', color: '#6B4EFF' },
    ITEM_UPDATED: { icon: <Settings2 size={14} />, bg: '#FFF5E4', color: '#D88A1D' },
    MAINTENANCE_CREATED: { icon: <Wrench size={14} />, bg: '#FDECEF', color: '#D84C5A' },
    MAINTENANCE_UPDATED: { icon: <ClipboardList size={14} />, bg: '#FFF5E4', color: '#D88A1D' },
    CONSUMABLE_USED: { icon: <Package size={14} />, bg: '#FFF5E4', color: '#D88A1D' },
  };
  const cfg = map[action] || { icon: <Activity size={14} />, bg: '#EDE9FF', color: '#6B4EFF' };
  return (
    <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: cfg.bg, color: cfg.color }}>
      {cfg.icon}
    </div>
  );
}

export function Dashboard() {
  const { currentUser, userProfile, currentSchoolId, currentRole } = useAuth();
  const navigate = useNavigate();
  const isDemo = useIsDemo(currentSchoolId);

  const { items, loading: invLoading } = useInventory(currentSchoolId);
  const { loading: movLoading } = useMovements(currentSchoolId);
  const { records: maintenance, loading: mntLoading } = useMaintenance(currentSchoolId);
  const { logs, loading: logLoading } = useAuditLogs(currentSchoolId, 10);

  const loading = invLoading || movLoading || mntLoading || logLoading;

  const stats = useMemo(() => {
    const total = items.length;
    const inUse = items.filter(i => i.status === 'In Use').length;
    const lowStock = items.filter(i => i.status === 'Low Stock').length;
    const maintenanceDue = maintenance.filter(m => m.status === 'Scheduled' || m.status === 'In Progress' || m.status === 'Overdue').length;
    return { total, inUse, lowStock, maintenanceDue };
  }, [items, maintenance]);

  const categoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    items.forEach(i => { counts[i.category] = (counts[i.category] || 0) + 1; });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [items]);

  const lowStockItems = useMemo(() => items.filter(i => i.status === 'Low Stock').slice(0, 5), [items]);
  const upcomingMaint = useMemo(() => maintenance.filter(m => m.status !== 'Completed').slice(0, 5), [maintenance]);

  const firstName = (userProfile?.displayName || currentUser?.displayName || 'there').split(' ')[0];
  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  const isEmpty = !loading && items.length === 0;

  return (
    <div className="max-w-[1200px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#A4A1B2] uppercase tracking-widest mb-1">
            LABORATORY OVERVIEW {isDemo && <span className="ml-2 px-1.5 py-0.5 bg-[#D88A1D] text-white rounded text-[10px]">DEMO</span>}
          </p>
          <h1 className="text-[26px] font-bold text-[#1B1930]">{greeting}, {firstName}.</h1>
          <p className="text-sm text-[#77758B] mt-0.5">Here's what's happening in your laboratory today.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-[#77758B]">{format(new Date(), 'dd MMM yyyy')}</span>
          {currentRole !== 'viewer' && <Button
            onClick={() => navigate('/inventory/new')}
            icon={<PackagePlus size={16} />}
          >
            Add Equipment
          </Button>}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Items" value={stats.total} icon={Boxes} loading={loading} iconColor="#6B4EFF" iconBg="#EDE9FF" />
        <StatCard title="In Use" value={stats.inUse} icon={Activity} loading={loading} iconColor="#4387D8" iconBg="#EAF3FF" />
        <StatCard title="Low Stock" value={stats.lowStock} icon={AlertTriangle} loading={loading} iconColor="#D88A1D" iconBg="#FFF5E4" />
        <StatCard title="Maintenance Due" value={stats.maintenanceDue} icon={Wrench} loading={loading} iconColor="#D84C5A" iconBg="#FDECEF" />
      </div>

      {isEmpty ? (
        <div className="bg-white rounded-[14px] border border-[#E8E6F0]">
          <EmptyState
            icon={Boxes}
            title="Your laboratory is ready"
            description="Start by adding your first inventory item. Everything will be tracked and organised from here."
            action={currentRole !== 'viewer' ? { label: '+ Add Equipment', onClick: () => navigate('/inventory/new') } : undefined}
          />
        </div>
      ) : (
        <>
          {/* Middle: Chart + Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            {/* Inventory Distribution */}
            <div className="lg:col-span-3 bg-white rounded-[14px] border border-[#E8E6F0] p-5">
              <h2 className="text-[15px] font-semibold text-[#1B1930] mb-4">Inventory Distribution</h2>
              {categoryData.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-sm text-[#A4A1B2]">No data yet</div>
              ) : (
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <ResponsiveContainer width={180} height={180}>
                    <PieChart>
                      <Pie data={categoryData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                        {categoryData.map((entry) => (
                          <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] || '#E8E6F0'} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => [String(value ?? 0), 'Items']} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex flex-col gap-2 flex-1">
                    {categoryData.map(entry => {
                      const pct = Math.round((entry.value / items.length) * 100);
                      return (
                        <div key={entry.name} className="flex items-center gap-2">
                          <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: CATEGORY_COLORS[entry.name] || '#E8E6F0' }} />
                          <span className="text-xs text-[#77758B] flex-1 truncate">{entry.name}</span>
                          <span className="text-xs font-semibold text-[#1B1930]">{entry.value}</span>
                          <span className="text-xs text-[#A4A1B2] w-9 text-right">{pct}%</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Recent Activity */}
            <div className="lg:col-span-2 bg-white rounded-[14px] border border-[#E8E6F0] p-5">
              <h2 className="text-[15px] font-semibold text-[#1B1930] mb-4">Recent Activity</h2>
              {logs.length === 0 ? (
                <div className="h-32 flex items-center justify-center text-sm text-[#A4A1B2]">No activity yet</div>
              ) : (
                <div className="space-y-3">
                  {logs.slice(0, 7).map(log => (
                    <div key={log.id} className="flex items-start gap-3">
                      <ActionIcon action={log.action} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-[#1B1930] leading-snug line-clamp-2">{log.description}</p>
                        <p className="text-[11px] text-[#A4A1B2] mt-0.5">{log.actorName} · {formatDistanceToNow(toDate(log.createdAt), { addSuffix: true })}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Bottom: Low Stock + Maintenance */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Low Stock */}
            <div className="bg-white rounded-[14px] border border-[#E8E6F0] p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[15px] font-semibold text-[#1B1930]">Low Stock Overview</h2>
                <button onClick={() => navigate('/inventory')} className="text-xs text-[#6B4EFF] hover:text-[#593CEB] font-medium flex items-center gap-1">
                  View all <ArrowRight size={12} />
                </button>
              </div>
              {lowStockItems.length === 0 ? (
                <p className="text-sm text-[#A4A1B2] py-6 text-center">All stock levels are healthy.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#E8E6F0]">
                        <th className="text-left pb-2 font-semibold text-[#A4A1B2] uppercase tracking-wide">Item</th>
                        <th className="text-right pb-2 font-semibold text-[#A4A1B2] uppercase tracking-wide">Avail.</th>
                        <th className="text-right pb-2 font-semibold text-[#A4A1B2] uppercase tracking-wide">Min.</th>
                        <th className="text-right pb-2 font-semibold text-[#A4A1B2] uppercase tracking-wide">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lowStockItems.map(item => (
                        <tr key={item.id} className="border-b border-[#E8E6F0] last:border-0 hover:bg-[#F9F8FE] cursor-pointer" onClick={() => navigate(`/inventory/${item.id}`)}>
                          <td className="py-2.5 font-medium text-[#1B1930]">{item.name}</td>
                          <td className="py-2.5 text-right text-[#D84C5A] font-semibold">{item.quantity}</td>
                          <td className="py-2.5 text-right text-[#77758B]">{item.minimumThreshold}</td>
                          <td className="py-2.5 text-right"><StatusBadge status={item.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Maintenance */}
            <div className="bg-white rounded-[14px] border border-[#E8E6F0] p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[15px] font-semibold text-[#1B1930]">Upcoming Maintenance</h2>
                <button onClick={() => navigate('/maintenance')} className="text-xs text-[#6B4EFF] hover:text-[#593CEB] font-medium flex items-center gap-1">
                  View all <ArrowRight size={12} />
                </button>
              </div>
              {upcomingMaint.length === 0 ? (
                <p className="text-sm text-[#A4A1B2] py-6 text-center">No upcoming maintenance scheduled.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#E8E6F0]">
                        <th className="text-left pb-2 font-semibold text-[#A4A1B2] uppercase tracking-wide">Equipment</th>
                        <th className="text-left pb-2 font-semibold text-[#A4A1B2] uppercase tracking-wide">Type</th>
                        <th className="text-right pb-2 font-semibold text-[#A4A1B2] uppercase tracking-wide">Due</th>
                        <th className="text-right pb-2 font-semibold text-[#A4A1B2] uppercase tracking-wide">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {upcomingMaint.map(r => (
                        <tr key={r.id} className="border-b border-[#E8E6F0] last:border-0 hover:bg-[#F9F8FE] cursor-pointer" onClick={() => navigate('/maintenance')}>
                          <td className="py-2.5 font-medium text-[#1B1930] max-w-[120px] truncate">{r.itemName}</td>
                          <td className="py-2.5 text-[#77758B]">{r.type}</td>
                          <td className="py-2.5 text-right text-[#77758B]">{format(toDate(r.dueDate), 'dd MMM')}</td>
                          <td className="py-2.5 text-right"><StatusBadge status={r.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
