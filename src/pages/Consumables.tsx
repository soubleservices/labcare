import { useMemo, useState } from 'react';
import { Beaker, PackagePlus, Minus, Plus, Search } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useApp } from '../contexts/AppContext';
import { useConsumables, useIsDemo, useAuditLogs, useLabs } from '../lib/hooks';
import { addConsumable, recordConsumableUsage, restockConsumable } from '../lib/firestore';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { TableSkeleton } from '../components/ui/LoadingSkeleton';
import type { Consumable } from '../types';

export function Consumables() {
  const { currentSchoolId, currentUser, userProfile, currentRole } = useAuth();
  const { addToast } = useApp();
  const isDemo = useIsDemo(currentSchoolId);
  const canOperate = currentRole !== 'viewer';
  const { consumables, loading } = useConsumables(currentSchoolId);
  const { logs } = useAuditLogs(currentSchoolId, 100);
  const { labs } = useLabs(currentSchoolId);
  const [now] = useState(() => Date.now());
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<'add' | 'usage' | 'restock' | null>(null);
  const [target, setTarget] = useState<Consumable | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', category: '', quantity: 0, unit: 'pcs', minimumThreshold: 0, storageLocation: '', amount: 1, session: '', supplier: '', notes: '' });
  const actorId = currentUser?.uid || '';
  const actorName = userProfile?.displayName || currentUser?.displayName || 'Staff';

  const filtered = useMemo(() => consumables.filter(c => `${c.name} ${c.category} ${c.storageLocation}`.toLowerCase().includes(search.toLowerCase())), [consumables, search]);
  const recentRestocks = logs.filter(log => log.action === 'CONSUMABLE_RESTOCKED' && now - log.createdAt.toDate().getTime() < 7 * 24 * 60 * 60 * 1000).length;
  const stats = [
    ['Total Consumables', consumables.length],
    ['Low Stock', consumables.filter(c => c.status === 'Low Stock').length],
    ['Out of Stock', consumables.filter(c => c.status === 'Out of Stock').length],
    ['Recently Restocked', recentRestocks],
  ];

  function openUsage(item: Consumable) { setTarget(item); setForm(p => ({ ...p, amount: 1, session: '', notes: '' })); setModal('usage'); }
  function openRestock(item: Consumable) { setTarget(item); setForm(p => ({ ...p, amount: 1, supplier: '', notes: '' })); setModal('restock'); }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!currentSchoolId) return;
    if (isDemo) { addToast({ type: 'warning', title: 'Demo mode', message: 'Changes are not saved in the demo workspace.' }); setModal(null); return; }
    setSaving(true);
    try {
      if (modal === 'add') {
        const labId = labs[0]?.id;
        if (!labId) throw new Error('Create a laboratory in Settings before adding consumables.');
        const quantity = form.quantity;
        await addConsumable(currentSchoolId, {
          schoolId: currentSchoolId, labId, name: form.name, category: form.category,
          quantity, unit: form.unit, minimumThreshold: form.minimumThreshold, storageLocation: form.storageLocation,
          status: quantity === 0 ? 'Out of Stock' : quantity <= form.minimumThreshold ? 'Low Stock' : 'Available',
          notes: form.notes, createdBy: actorId,
        }, actorId, actorName);
      } else if (modal === 'usage' && target) {
        await recordConsumableUsage(currentSchoolId, target.id, target.name, form.amount, form.session, form.notes, actorId, actorName);
      } else if (modal === 'restock' && target) {
        await restockConsumable(currentSchoolId, target.id, target.name, form.amount, form.supplier, form.notes, actorId, actorName);
      }
      addToast({ type: 'success', title: 'Consumable updated' });
      setModal(null);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Update failed', message: err.message });
    } finally { setSaving(false); }
  }

  return (
    <div className="max-w-[1200px] mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-2xl font-bold">Consumables Management</h1><p className="text-sm text-[#77758B]">Keep track of materials that your laboratory uses regularly.</p></div>
        {canOperate && <Button icon={<PackagePlus size={16} />} onClick={() => setModal('add')}>Add Material</Button>}
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(([label, value]) => <div key={String(label)} className="bg-white border border-[#E8E6F0] rounded-[14px] p-5"><p className="text-xs text-[#77758B] font-medium">{label}</p><p className="text-[28px] font-bold mt-1">{value}</p></div>)}
      </div>
      <div className="bg-white border border-[#E8E6F0] rounded-[14px] overflow-hidden">
        <div className="p-4 border-b border-[#E8E6F0] relative">
          <Search size={15} className="absolute left-7 top-1/2 -translate-y-1/2 text-[#A4A1B2]" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search consumables…" className="h-10 pl-9 pr-4 border border-[#E8E6F0] rounded-[9px] text-sm w-full sm:w-72" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="bg-[#F9F8FE]">{['Material','Category','Quantity','Unit','Minimum','Location','Updated','Actions'].map(h => <th key={h} className="px-4 py-3 text-left text-[11px] text-[#A4A1B2] uppercase font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={8}><TableSkeleton rows={5} cols={8} /></td></tr> : filtered.length === 0 ? <tr><td colSpan={8}><EmptyState icon={Beaker} title="No consumables" description="Add the first material used in your laboratory." action={canOperate ? { label: 'Add Material', onClick: () => setModal('add') } : undefined} /></td></tr> :
              filtered.map(c => <tr key={c.id} className="border-t border-[#E8E6F0]">
                <td className="px-4 py-3.5"><p className="text-sm font-medium">{c.name}</p><StatusBadge status={c.status} /></td>
                <td className="px-4 py-3.5 text-sm text-[#77758B]">{c.category}</td>
                <td className="px-4 py-3.5 text-sm font-semibold">{c.quantity}</td><td className="px-4 py-3.5 text-sm text-[#77758B]">{c.unit}</td>
                <td className="px-4 py-3.5 text-sm text-[#77758B]">{c.minimumThreshold}</td><td className="px-4 py-3.5 text-sm text-[#77758B]">{c.storageLocation}</td>
                <td className="px-4 py-3.5 text-xs text-[#A4A1B2]">{c.updatedAt?.toDate?.().toLocaleDateString() || '—'}</td>
                <td className="px-4 py-3.5">{canOperate&&<div className="flex gap-2"><Button size="sm" variant="secondary" icon={<Minus size={13}/>} onClick={() => openUsage(c)}>Use</Button><Button size="sm" icon={<Plus size={13}/>} onClick={() => openRestock(c)}>Restock</Button></div>}</td>
              </tr>)}
            </tbody>
          </table>
        </div>
      </div>
      <Modal open={!!modal} onClose={() => setModal(null)} title={modal === 'add' ? 'Add Material' : modal === 'usage' ? `Record Usage — ${target?.name || ''}` : `Restock — ${target?.name || ''}`}>
        <form onSubmit={submit} className="space-y-4">
          {modal === 'add' && <><div className="grid sm:grid-cols-2 gap-4"><Input label="Material name" value={form.name} onChange={e => setForm(p=>({...p,name:e.target.value}))} required /><Input label="Category" value={form.category} onChange={e => setForm(p=>({...p,category:e.target.value}))} required /></div><div className="grid grid-cols-3 gap-3"><Input label="Quantity" type="number" min={0} value={String(form.quantity)} onChange={e=>setForm(p=>({...p,quantity:Number(e.target.value)}))}/><Input label="Unit" value={form.unit} onChange={e=>setForm(p=>({...p,unit:e.target.value}))}/><Input label="Minimum" type="number" min={0} value={String(form.minimumThreshold)} onChange={e=>setForm(p=>({...p,minimumThreshold:Number(e.target.value)}))}/></div><Input label="Storage location" value={form.storageLocation} onChange={e=>setForm(p=>({...p,storageLocation:e.target.value}))} required /></>}
          {(modal === 'usage' || modal === 'restock') && <><Input label={modal === 'usage' ? 'Quantity consumed' : 'Quantity added'} type="number" min={1} value={String(form.amount)} onChange={e=>setForm(p=>({...p,amount:Number(e.target.value)}))} required /><Input label={modal === 'usage' ? 'Session reference' : 'Supplier reference'} value={modal === 'usage' ? form.session : form.supplier} onChange={e=>setForm(p=>modal === 'usage' ? {...p,session:e.target.value} : {...p,supplier:e.target.value})} required={modal === 'usage'}/></>}
          <Input label="Notes" value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))}/>
          <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={()=>setModal(null)}>Cancel</Button><Button type="submit" loading={saving}>Save</Button></div>
        </form>
      </Modal>
    </div>
  );
}
