import React, { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search, Download, Plus, Eye, Edit2, Package,
  ChevronLeft, ChevronRight, X,
} from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '../contexts/AuthContext';
import { useApp } from '../contexts/AppContext';
import { useInventory, useIsDemo, useLabs } from '../lib/hooks';
import { addInventoryItem, updateInventoryItem } from '../lib/firestore';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { TableSkeleton } from '../components/ui/LoadingSkeleton';
import type { InventoryItem, ItemCategory, ItemCondition } from '../types';

const CATEGORIES: ItemCategory[] = ['Electronics','Robotics','Tools','Science Equipment','Computers','Safety Equipment','Consumables','Other'];
const CONDITIONS: ItemCondition[] = ['New','Good','Fair','Needs Repair','Unusable'];
const STATUSES = ['Available','In Use','Low Stock','Under Maintenance','Retired'];
const PAGE_SIZES = [10, 25, 50];

function toDate(ts: any): Date {
  if (!ts?.toDate) return new Date(0);
  return ts.toDate();
}

function EquipmentForm({
  initial, onSave, onCancel, loading,
}: {
  initial?: Partial<InventoryItem>;
  onSave: (data: Partial<InventoryItem>) => Promise<void>;
  onCancel: () => void;
  loading: boolean;
}) {
  const [form, setForm] = useState<Partial<InventoryItem>>({
    name: '', itemCode: '', category: 'Electronics', brand: '',
    quantity: 1, unit: 'pcs', storageLocation: '', condition: 'Good',
    minimumThreshold: 1, notes: '',
    ...initial,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (k: keyof InventoryItem, v: any) => {
    setForm(p => ({ ...p, [k]: v }));
    setErrors(p => { const e = { ...p }; delete e[k]; return e; });
  };

  function validate() {
    const e: Record<string, string> = {};
    if (!form.name?.trim()) e.name = 'Name is required';
    if (!form.itemCode?.trim()) e.itemCode = 'Item code is required';
    if (!form.category) e.category = 'Category is required';
    if (form.quantity == null || form.quantity < 0) e.quantity = 'Quantity must be 0 or more';
    if (!form.storageLocation?.trim()) e.storageLocation = 'Storage location is required';
    if (form.minimumThreshold == null || form.minimumThreshold < 0) e.minimumThreshold = 'Must be 0 or more';
    return e;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    await onSave(form);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <Input label="Equipment name" value={form.name || ''} onChange={e => set('name', e.target.value)} error={errors.name} placeholder="e.g. Arduino Uno" required />
        </div>
        <Input label="Item code" value={form.itemCode || ''} onChange={e => set('itemCode', e.target.value)} error={errors.itemCode} placeholder="e.g. ELEC-001" required />
        <Select
          label="Category"
          value={form.category || ''}
          onChange={e => set('category', e.target.value as ItemCategory)}
          options={CATEGORIES.map(c => ({ value: c, label: c }))}
          error={errors.category}
          required
        />
        <Input label="Brand / Manufacturer" value={form.brand || ''} onChange={e => set('brand', e.target.value)} placeholder="Optional" />
        <div className="grid grid-cols-2 gap-2">
          <Input label="Quantity" type="number" min={0} value={String(form.quantity ?? '')} onChange={e => set('quantity', parseInt(e.target.value) || 0)} error={errors.quantity} required />
          <Input label="Unit" value={form.unit || ''} onChange={e => set('unit', e.target.value)} placeholder="pcs" />
        </div>
        <Input label="Storage location" value={form.storageLocation || ''} onChange={e => set('storageLocation', e.target.value)} error={errors.storageLocation} placeholder="e.g. Cabinet A, Shelf 2" required />
        <Select
          label="Condition"
          value={form.condition || ''}
          onChange={e => set('condition', e.target.value as ItemCondition)}
          options={CONDITIONS.map(c => ({ value: c, label: c }))}
        />
        <Input label="Min. stock threshold" type="number" min={0} value={String(form.minimumThreshold ?? '')} onChange={e => set('minimumThreshold', parseInt(e.target.value) || 0)} error={errors.minimumThreshold} />
        <div className="col-span-2">
          <label className="block text-sm font-medium text-[#1B1930] mb-1.5">Notes</label>
          <textarea
            className="w-full border border-[#E8E6F0] rounded-[9px] p-3 text-sm text-[#1B1930] placeholder:text-[#A4A1B2] focus:outline-none focus:ring-2 focus:ring-[#6B4EFF]/30 focus:border-[#6B4EFF] resize-none"
            rows={3}
            value={form.notes || ''}
            onChange={e => set('notes', e.target.value)}
            placeholder="Optional notes about this item…"
          />
        </div>
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" loading={loading}>{initial?.id ? 'Save Changes' : 'Save Equipment'}</Button>
      </div>
    </form>
  );
}

export function Inventory({ initialAddOpen = false }: { initialAddOpen?: boolean }) {
  const { currentSchoolId, currentUser, userProfile, currentRole } = useAuth();
  const { addToast } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isDemo = useIsDemo(currentSchoolId);
  const canOperate = currentRole !== 'viewer';

  const { items, loading } = useInventory(currentSchoolId);
  const { labs } = useLabs(currentSchoolId);

  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [addOpen, setAddOpen] = useState(initialAddOpen);
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    let list = [...items];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(i =>
        i.name.toLowerCase().includes(q) ||
        i.itemCode.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.storageLocation.toLowerCase().includes(q),
      );
    }
    if (categoryFilter) list = list.filter(i => i.category === categoryFilter);
    if (statusFilter) list = list.filter(i => i.status === statusFilter);
    if (locationFilter) list = list.filter(i => i.storageLocation === locationFilter);
    return list;
  }, [items, search, categoryFilter, statusFilter, locationFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const actorName = userProfile?.displayName || currentUser?.displayName || 'Staff';
  const actorId = currentUser?.uid || 'unknown';

  React.useEffect(() => {
    setSearch(searchParams.get('search') || '');
    setPage(1);
  }, [searchParams]);

  async function handleAdd(form: Partial<InventoryItem>) {
    if (!currentSchoolId) return;
    if (isDemo) { addToast({ type: 'warning', title: 'Demo mode', message: 'Changes are not saved in the demo workspace.' }); setAddOpen(false); return; }
    if (items.some(item => item.itemCode.toLowerCase() === form.itemCode?.trim().toLowerCase())) {
      addToast({ type: 'error', title: 'Duplicate item code', message: 'An item with this code already exists in this workspace.' });
      return;
    }
    setSaving(true);
    try {
      const labId = labs[0]?.id;
      if (!labId) throw new Error('Create a laboratory in Settings before adding inventory.');
      const qty = form.quantity || 0;
      const minT = form.minimumThreshold || 0;
      const status = qty === 0 ? 'Low Stock' : qty <= minT ? 'Low Stock' : 'Available';
      await addInventoryItem(currentSchoolId, {
        ...form as Omit<InventoryItem, 'id' | 'createdAt' | 'updatedAt'>,
        schoolId: currentSchoolId,
        labId,
        status,
        createdBy: actorId,
      }, actorId, actorName);
      addToast({ type: 'success', title: 'Equipment added', message: `${form.name} has been added to inventory.` });
      setAddOpen(false);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Failed to add', message: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function handleEdit(form: Partial<InventoryItem>) {
    if (!currentSchoolId || !editItem) return;
    if (isDemo) { addToast({ type: 'warning', title: 'Demo mode', message: 'Changes are not saved in the demo workspace.' }); setEditItem(null); return; }
    setSaving(true);
    try {
      if (items.some(item => item.id !== editItem.id && item.itemCode.toLowerCase() === form.itemCode?.trim().toLowerCase())) {
        throw new Error('An item with this code already exists in this workspace.');
      }
      const quantity = form.quantity ?? editItem.quantity;
      const minimumThreshold = form.minimumThreshold ?? editItem.minimumThreshold;
      const status = editItem.status === 'Retired' || editItem.status === 'Under Maintenance'
        ? editItem.status
        : quantity <= minimumThreshold ? 'Low Stock' : 'Available';
      await updateInventoryItem(currentSchoolId, editItem.id, { ...form, status }, actorId, actorName);
      addToast({ type: 'success', title: 'Item updated' });
      setEditItem(null);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Update failed', message: err.message });
    } finally {
      setSaving(false);
    }
  }

  function exportCSV() {
    const headers = ['Name','Item Code','Category','Location','Quantity','Condition','Status'];
    const rows = filtered.map(i => [i.name, i.itemCode, i.category, i.storageLocation, i.quantity, i.condition, i.status]);
    const csv = [headers, ...rows].map(r => r.map(value => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'inventory.csv'; a.click();
  }

  return (
    <div className="max-w-[1200px] mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1B1930]">Equipment Inventory</h1>
          <p className="text-sm text-[#77758B] mt-0.5">Manage every resource in your laboratory.</p>
        </div>
        {canOperate && <Button onClick={() => setAddOpen(true)} icon={<Plus size={16} />}>Add Equipment</Button>}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-[14px] border border-[#E8E6F0] p-4">
        <div className="flex flex-wrap gap-3">
          <div className="flex-1 min-w-[200px] relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A4A1B2]" />
            <input
              type="search"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by name, code, category, location…"
              className="w-full h-10 pl-9 pr-4 border border-[#E8E6F0] rounded-[9px] text-sm text-[#1B1930] placeholder:text-[#A4A1B2] focus:outline-none focus:ring-2 focus:ring-[#6B4EFF]/30 focus:border-[#6B4EFF]"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={e => { setCategoryFilter(e.target.value); setPage(1); }}
            className="h-10 px-3 border border-[#E8E6F0] rounded-[9px] text-sm text-[#1B1930] bg-white focus:outline-none focus:ring-2 focus:ring-[#6B4EFF]/30"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
            className="h-10 px-3 border border-[#E8E6F0] rounded-[9px] text-sm text-[#1B1930] bg-white focus:outline-none focus:ring-2 focus:ring-[#6B4EFF]/30"
          >
            <option value="">All Statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select
            value={locationFilter}
            onChange={e => { setLocationFilter(e.target.value); setPage(1); }}
            className="h-10 px-3 border border-[#E8E6F0] rounded-[9px] text-sm text-[#1B1930] bg-white focus:outline-none focus:ring-2 focus:ring-[#6B4EFF]/30"
          >
            <option value="">All Locations</option>
            {[...new Set(items.map(item => item.storageLocation))].sort().map(location => <option key={location} value={location}>{location}</option>)}
          </select>
          {(search || categoryFilter || statusFilter || locationFilter) && (
            <Button variant="ghost" size="sm" onClick={() => { setSearch(''); setCategoryFilter(''); setStatusFilter(''); setLocationFilter(''); setPage(1); }} icon={<X size={14} />}>Clear</Button>
          )}
          <Button variant="secondary" size="sm" onClick={exportCSV} icon={<Download size={14} />}>Export CSV</Button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-[14px] border border-[#E8E6F0] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#E8E6F0] bg-[#F9F8FE]">
                {['Item','Item Code','Category','Location','Qty','Condition','Status','Updated','Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[11px] font-semibold text-[#A4A1B2] uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9}><TableSkeleton rows={6} cols={9} /></td></tr>
              ) : paged.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    <EmptyState
                      icon={Package}
                      title={search || categoryFilter || statusFilter ? 'No items match your filters' : 'No equipment yet'}
                      description={search || categoryFilter || statusFilter ? 'Try adjusting your search or filters.' : 'Add your first item to get started.'}
                      action={canOperate && !search && !categoryFilter && !statusFilter && !locationFilter ? { label: '+ Add Equipment', onClick: () => setAddOpen(true) } : undefined}
                    />
                  </td>
                </tr>
              ) : (
                paged.map((item, idx) => (
                  <tr
                    key={item.id}
                    className={`border-b border-[#E8E6F0] last:border-0 hover:bg-[#F9F8FE] transition-colors cursor-pointer ${idx % 2 === 0 ? '' : 'bg-[#FAFAFA]'}`}
                    onClick={() => navigate(`/inventory/${item.id}`)}
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#EDE9FF] flex items-center justify-center flex-shrink-0">
                          <Package size={14} className="text-[#6B4EFF]" />
                        </div>
                        <span className="text-sm font-medium text-[#1B1930] max-w-[160px] truncate">{item.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-mono text-[#77758B]">{item.itemCode}</td>
                    <td className="px-4 py-3.5 text-xs text-[#77758B]">{item.category}</td>
                    <td className="px-4 py-3.5 text-xs text-[#77758B] max-w-[120px] truncate">{item.storageLocation}</td>
                    <td className="px-4 py-3.5 text-sm font-semibold text-[#1B1930]">{item.quantity} <span className="text-xs font-normal text-[#A4A1B2]">{item.unit}</span></td>
                    <td className="px-4 py-3.5"><StatusBadge status={item.condition} /></td>
                    <td className="px-4 py-3.5"><StatusBadge status={item.status} /></td>
                    <td className="px-4 py-3.5 text-xs text-[#A4A1B2] whitespace-nowrap">{format(toDate(item.updatedAt), 'dd MMM yy')}</td>
                    <td className="px-4 py-3.5" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => navigate(`/inventory/${item.id}`)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#A4A1B2] hover:text-[#6B4EFF] hover:bg-[#EDE9FF] transition-colors"
                          title="View details"
                        >
                          <Eye size={14} />
                        </button>
                        {canOperate && <button
                          onClick={() => setEditItem(item)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#A4A1B2] hover:text-[#1B1930] hover:bg-[#F6F7FB] transition-colors"
                          title="Edit"
                        >
                          <Edit2 size={14} />
                        </button>}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && filtered.length > 0 && (
          <div className="border-t border-[#E8E6F0] px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-xs text-[#77758B]">Rows per page:</span>
              <select
                value={pageSize}
                onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}
                className="h-7 px-2 border border-[#E8E6F0] rounded-lg text-xs text-[#1B1930] bg-white focus:outline-none"
              >
                {PAGE_SIZES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <span className="text-xs text-[#A4A1B2]">{filtered.length} total</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#77758B]">Page {page} of {totalPages}</span>
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="w-7 h-7 rounded-lg border border-[#E8E6F0] flex items-center justify-center text-[#77758B] hover:bg-[#F6F7FB] disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                <ChevronLeft size={14} />
              </button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="w-7 h-7 rounded-lg border border-[#E8E6F0] flex items-center justify-center text-[#77758B] hover:bg-[#F6F7FB] disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Equipment" subtitle="Enter the details of the new inventory item.">
        <EquipmentForm onSave={handleAdd} onCancel={() => setAddOpen(false)} loading={saving} />
      </Modal>

      {/* Edit Modal */}
      <Modal open={!!editItem} onClose={() => setEditItem(null)} title="Edit Equipment" subtitle="Update the inventory item details.">
        {editItem && <EquipmentForm initial={editItem} onSave={handleEdit} onCancel={() => setEditItem(null)} loading={saving} />}
      </Modal>
    </div>
  );
}
