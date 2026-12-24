import React, { useState, useMemo } from 'react';
import {
  ArrowUpRight, ArrowDownLeft, Plus, RotateCcw, Search,
  ChevronLeft, ChevronRight,
} from 'lucide-react';
import { format } from 'date-fns';
import { Timestamp } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { useApp } from '../contexts/AppContext';
import { useMovements, useInventory, useIsDemo } from '../lib/hooks';
import { issueEquipment, returnEquipment } from '../lib/firestore';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { TableSkeleton } from '../components/ui/LoadingSkeleton';
import type { Movement } from '../types';

function toDate(ts: any): Date {
  if (!ts?.toDate) return new Date(0);
  return ts.toDate();
}

export function Movements() {
  const { currentSchoolId, currentUser, userProfile, currentRole } = useAuth();
  const { addToast } = useApp();
  const isDemo = useIsDemo(currentSchoolId);
  const canOperate = currentRole !== 'viewer';

  const { movements, loading: movLoading } = useMovements(currentSchoolId);
  const { items } = useInventory(currentSchoolId);

  const [tab, setTab] = useState<'active' | 'all' | 'returned'>('active');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [issueOpen, setIssueOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnTarget, setReturnTarget] = useState<Movement | null>(null);
  const [saving, setSaving] = useState(false);

  // Issue form state
  const [issueForm, setIssueForm] = useState({
    itemId: '', quantity: 1, issuedTo: '', session: '',
    issueDate: format(new Date(), 'yyyy-MM-dd'),
    expectedReturn: '', notes: '',
  });
  const [issueErrors, setIssueErrors] = useState<Record<string, string>>({});

  // Return form state
  const [returnForm, setReturnForm] = useState({
    quantityReturned: 1, conditionAfterReturn: 'Good',
    missingQuantity: 0, damagedQuantity: 0, notes: '',
  });

  const actorName = userProfile?.displayName || currentUser?.displayName || 'Staff';
  const actorId = currentUser?.uid || '';
  const selectedItem = items.find(i => i.id === issueForm.itemId);

  const filtered = useMemo(() => {
    let list = movements;
    if (tab === 'active') list = list.filter(m => m.status === 'active' || m.status === 'overdue');
    if (tab === 'returned') list = list.filter(m => m.status === 'returned');
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(m =>
        m.itemName.toLowerCase().includes(q) ||
        m.issuedTo.toLowerCase().includes(q) ||
        m.session.toLowerCase().includes(q),
      );
    }
    return list;
  }, [movements, tab, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  async function handleIssue(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!issueForm.itemId) errs.itemId = 'Select an item';
    if (!issueForm.issuedTo.trim()) errs.issuedTo = 'Staff name required';
    if (!issueForm.session.trim()) errs.session = 'Session/purpose required';
    if (issueForm.quantity < 1) errs.quantity = 'Quantity must be at least 1';
    if (Object.keys(errs).length) { setIssueErrors(errs); return; }

    if (isDemo) { addToast({ type: 'warning', title: 'Demo mode', message: 'Changes are not saved in demo.' }); setIssueOpen(false); return; }
    setSaving(true);
    try {
      const item = items.find(i => i.id === issueForm.itemId);
      if (!item) throw new Error('Item not found');
      if (item.quantity < issueForm.quantity) throw new Error(`Only ${item.quantity} available`);

      await issueEquipment(currentSchoolId!, {
        schoolId: currentSchoolId!,
        labId: item.labId,
        itemId: item.id,
        itemName: item.name,
        itemCode: item.itemCode,
        quantity: issueForm.quantity,
        issuedTo: issueForm.issuedTo,
        session: issueForm.session,
        issueDate: Timestamp.fromDate(new Date(issueForm.issueDate)),
        expectedReturn: issueForm.expectedReturn ? Timestamp.fromDate(new Date(issueForm.expectedReturn)) : undefined,
        notes: issueForm.notes,
        createdBy: actorId,
      }, actorId, actorName);
      addToast({ type: 'success', title: 'Equipment issued', message: `${issueForm.quantity}× ${item.name} issued to ${issueForm.issuedTo}` });
      setIssueOpen(false);
      setIssueForm({ itemId: '', quantity: 1, issuedTo: '', session: '', issueDate: format(new Date(), 'yyyy-MM-dd'), expectedReturn: '', notes: '' });
    } catch (err: any) {
      addToast({ type: 'error', title: 'Issue failed', message: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function handleReturn(e: React.FormEvent) {
    e.preventDefault();
    if (!returnTarget) return;
    if (returnForm.quantityReturned + returnForm.missingQuantity + returnForm.damagedQuantity !== returnTarget.quantity) {
      addToast({ type: 'error', title: 'Quantities do not match', message: 'Returned, missing, and damaged quantities must account for the full issue.' });
      return;
    }
    if (isDemo) { addToast({ type: 'warning', title: 'Demo mode', message: 'Changes are not saved in demo.' }); setReturnOpen(false); return; }
    setSaving(true);
    try {
      await returnEquipment(currentSchoolId!, returnTarget.id, returnTarget.itemId, {
        quantityReturned: returnForm.quantityReturned,
        conditionAfterReturn: returnForm.conditionAfterReturn,
        missingQuantity: returnForm.missingQuantity,
        damagedQuantity: returnForm.damagedQuantity,
        notes: returnForm.notes,
        itemName: returnTarget.itemName,
      }, actorId, actorName);
      addToast({ type: 'success', title: 'Return recorded', message: `${returnForm.quantityReturned}× ${returnTarget.itemName} returned.` });
      setReturnOpen(false);
      setReturnTarget(null);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Return failed', message: err.message });
    } finally {
      setSaving(false);
    }
  }

  const availableItems = items.filter(i => i.status !== 'Retired' && i.status !== 'Under Maintenance');
  const activeMovements = movements.filter(m => m.status === 'active' || m.status === 'overdue');

  return (
    <div className="max-w-[1200px] mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1B1930]">Issue & Return</h1>
          <p className="text-sm text-[#77758B] mt-0.5">Track equipment movement and maintain accurate stock records.</p>
        </div>
        <div className="flex gap-3">
          {canOperate && <Button variant="secondary" onClick={() => { const movement = activeMovements[0] || null; setReturnTarget(movement); if (movement) setReturnForm({ quantityReturned: movement.quantity, conditionAfterReturn: 'Good', missingQuantity: 0, damagedQuantity: 0, notes: '' }); setReturnOpen(true); }} icon={<RotateCcw size={16} />}>Record Return</Button>}
          {canOperate && <Button onClick={() => setIssueOpen(true)} icon={<Plus size={16} />}>Issue Equipment</Button>}
        </div>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Active Issues', value: movements.filter(m => m.status === 'active').length, color: '#4387D8', bg: '#EAF3FF' },
          { label: 'Overdue', value: movements.filter(m => m.status === 'overdue').length, color: '#D84C5A', bg: '#FDECEF' },
          { label: 'Returned', value: movements.filter(m => m.status === 'returned').length, color: '#16866A', bg: '#E7F6EF' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-[14px] border border-[#E8E6F0] p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: s.bg }}>
              <span className="text-lg font-bold" style={{ color: s.color }}>{s.value}</span>
            </div>
            <span className="text-sm font-medium text-[#77758B]">{s.label}</span>
          </div>
        ))}
      </div>

      {/* Tabs + Search */}
      <div className="bg-white rounded-[14px] border border-[#E8E6F0] overflow-hidden">
        <div className="flex items-center gap-1 px-4 pt-4 border-b border-[#E8E6F0]">
          {(['active', 'all', 'returned'] as const).map(t => (
            <button
              key={t}
              onClick={() => { setTab(t); setPage(1); }}
              className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors capitalize -mb-px
                ${tab === t ? 'text-[#6B4EFF] border-b-2 border-[#6B4EFF]' : 'text-[#77758B] hover:text-[#1B1930]'}`}
            >
              {t === 'active' ? 'Active Issues' : t === 'returned' ? 'Returned' : 'All Movements'}
            </button>
          ))}
          <div className="ml-auto pb-2">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A4A1B2]" />
              <input
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search…"
                className="h-8 pl-8 pr-3 border border-[#E8E6F0] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#6B4EFF]/20 focus:border-[#6B4EFF] w-48"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#E8E6F0] bg-[#F9F8FE]">
                {['Item','Qty','Issued To','Session','Issue Date','Expected Return','Status','Action'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[11px] font-semibold text-[#A4A1B2] uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {movLoading ? (
                <tr><td colSpan={8}><TableSkeleton rows={5} cols={8} /></td></tr>
              ) : paged.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      icon={ArrowUpRight}
                      title="No movements found"
                      description={tab === 'active' ? 'No equipment is currently issued.' : 'No movements recorded yet.'}
                      action={canOperate && tab === 'active' ? { label: 'Issue Equipment', onClick: () => setIssueOpen(true) } : undefined}
                    />
                  </td>
                </tr>
              ) : (
                paged.map(mov => (
                  <tr key={mov.id} className="border-b border-[#E8E6F0] last:border-0 hover:bg-[#F9F8FE]">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 ${mov.type === 'issue' ? 'bg-[#EAF3FF]' : 'bg-[#E7F6EF]'}`}>
                          {mov.type === 'issue' ? <ArrowUpRight size={12} className="text-[#4387D8]" /> : <ArrowDownLeft size={12} className="text-[#16866A]" />}
                        </div>
                        <span className="text-sm font-medium text-[#1B1930]">{mov.itemName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-sm font-semibold text-[#1B1930]">{mov.quantity}</td>
                    <td className="px-4 py-3.5 text-sm text-[#77758B]">{mov.issuedTo}</td>
                    <td className="px-4 py-3.5 text-xs text-[#77758B] max-w-[140px] truncate">{mov.session}</td>
                    <td className="px-4 py-3.5 text-xs text-[#77758B] whitespace-nowrap">{format(toDate(mov.issueDate), 'dd MMM yyyy')}</td>
                    <td className="px-4 py-3.5 text-xs text-[#77758B] whitespace-nowrap">{mov.expectedReturn ? format(toDate(mov.expectedReturn), 'dd MMM yyyy') : '—'}</td>
                    <td className="px-4 py-3.5"><StatusBadge status={mov.status} /></td>
                    <td className="px-4 py-3.5">
                      {canOperate && (mov.status === 'active' || mov.status === 'overdue') && (
                        <Button size="sm" variant="secondary" onClick={() => { setReturnTarget(mov); setReturnForm({ quantityReturned: mov.quantity, conditionAfterReturn: 'Good', missingQuantity: 0, damagedQuantity: 0, notes: '' }); setReturnOpen(true); }}>
                          Return
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {!movLoading && filtered.length > pageSize && (
          <div className="border-t border-[#E8E6F0] px-4 py-3 flex items-center justify-between">
            <span className="text-xs text-[#A4A1B2]">{filtered.length} total</span>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="w-7 h-7 rounded-lg border border-[#E8E6F0] flex items-center justify-center text-[#77758B] hover:bg-[#F6F7FB] disabled:opacity-40">
                <ChevronLeft size={14} />
              </button>
              <span className="text-xs text-[#77758B]">{page}/{totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="w-7 h-7 rounded-lg border border-[#E8E6F0] flex items-center justify-center text-[#77758B] hover:bg-[#F6F7FB] disabled:opacity-40">
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Issue Modal */}
      <Modal open={issueOpen} onClose={() => setIssueOpen(false)} title="Issue Equipment" subtitle="Record equipment being taken from the lab.">
        <form onSubmit={handleIssue} className="space-y-4">
          <Select
            label="Equipment"
            value={issueForm.itemId}
            onChange={e => setIssueForm(p => ({ ...p, itemId: e.target.value }))}
            options={availableItems.map(i => ({ value: i.id, label: `${i.name} (${i.quantity} ${i.unit} available)` }))}
            placeholder="Select equipment…"
            error={issueErrors.itemId}
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Quantity to issue"
              type="number"
              min={1}
              max={selectedItem?.quantity}
              value={String(issueForm.quantity)}
              onChange={e => setIssueForm(p => ({ ...p, quantity: parseInt(e.target.value) || 1 }))}
              error={issueErrors.quantity}
              hint={selectedItem ? `${selectedItem.quantity} available` : undefined}
              required
            />
            <Input
              label="Issue date"
              type="date"
              value={issueForm.issueDate}
              onChange={e => setIssueForm(p => ({ ...p, issueDate: e.target.value }))}
              required
            />
          </div>
          <Input
            label="Issued to (staff member)"
            value={issueForm.issuedTo}
            onChange={e => setIssueForm(p => ({ ...p, issuedTo: e.target.value }))}
            error={issueErrors.issuedTo}
            placeholder="Full name of authorised staff"
            required
          />
          <Input
            label="Session / Purpose"
            value={issueForm.session}
            onChange={e => setIssueForm(p => ({ ...p, session: e.target.value }))}
            error={issueErrors.session}
            placeholder="e.g. Robotics Workshop — Batch A"
            required
          />
          <Input
            label="Expected return date"
            type="date"
            value={issueForm.expectedReturn}
            onChange={e => setIssueForm(p => ({ ...p, expectedReturn: e.target.value }))}
          />
          <div>
            <label className="block text-sm font-medium text-[#1B1930] mb-1.5">Notes</label>
            <textarea
              className="w-full border border-[#E8E6F0] rounded-[9px] p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#6B4EFF]/30 focus:border-[#6B4EFF] resize-none"
              rows={2}
              value={issueForm.notes}
              onChange={e => setIssueForm(p => ({ ...p, notes: e.target.value }))}
              placeholder="Optional notes…"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIssueOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Issue Equipment</Button>
          </div>
        </form>
      </Modal>

      {/* Return Modal */}
      <Modal open={returnOpen} onClose={() => setReturnOpen(false)} title="Record Return" subtitle={returnTarget ? `Returning: ${returnTarget.itemName}` : 'Select an active issue to return'}>
        {!returnTarget ? (
          <div className="space-y-3">
            <p className="text-sm text-[#77758B] mb-3">Select the issue to record a return for:</p>
            {activeMovements.length === 0 ? (
              <p className="text-sm text-[#A4A1B2] text-center py-4">No active issues to return.</p>
            ) : (
              activeMovements.map(m => (
                <button
                  key={m.id}
                  onClick={() => { setReturnTarget(m); setReturnForm({ quantityReturned: m.quantity, conditionAfterReturn: 'Good', missingQuantity: 0, damagedQuantity: 0, notes: '' }); }}
                  className="w-full text-left border border-[#E8E6F0] rounded-[9px] p-3 hover:bg-[#F9F8FE] hover:border-[#6B4EFF]/30 transition-all"
                >
                  <p className="text-sm font-medium text-[#1B1930]">{m.itemName}</p>
                  <p className="text-xs text-[#77758B] mt-0.5">{m.quantity} pcs · Issued to {m.issuedTo} · {format(toDate(m.issueDate), 'dd MMM')}</p>
                </button>
              ))
            )}
            <div className="flex justify-end pt-2">
              <Button variant="secondary" onClick={() => setReturnOpen(false)}>Cancel</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleReturn} className="space-y-4">
            <div className="p-3 bg-[#F9F8FE] rounded-[9px] text-sm">
              <p className="font-medium text-[#1B1930]">{returnTarget.itemName}</p>
              <p className="text-xs text-[#77758B] mt-0.5">Issued {returnTarget.quantity} units to {returnTarget.issuedTo}</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Input label="Qty returned" type="number" min={0} max={returnTarget.quantity} value={String(returnForm.quantityReturned)} onChange={e => setReturnForm(p => ({ ...p, quantityReturned: parseInt(e.target.value) || 0 }))} required />
              <Input label="Missing" type="number" min={0} value={String(returnForm.missingQuantity)} onChange={e => setReturnForm(p => ({ ...p, missingQuantity: parseInt(e.target.value) || 0 }))} />
              <Input label="Damaged" type="number" min={0} value={String(returnForm.damagedQuantity)} onChange={e => setReturnForm(p => ({ ...p, damagedQuantity: parseInt(e.target.value) || 0 }))} />
            </div>
            <Select
              label="Condition after return"
              value={returnForm.conditionAfterReturn}
              onChange={e => setReturnForm(p => ({ ...p, conditionAfterReturn: e.target.value }))}
              options={[{value:'New',label:'New'},{value:'Good',label:'Good'},{value:'Fair',label:'Fair'},{value:'Needs Repair',label:'Needs Repair'},{value:'Unusable',label:'Unusable'}]}
            />
            <div>
              <label className="block text-sm font-medium text-[#1B1930] mb-1.5">Notes</label>
              <textarea className="w-full border border-[#E8E6F0] rounded-[9px] p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#6B4EFF]/30 focus:border-[#6B4EFF] resize-none" rows={2} value={returnForm.notes} onChange={e => setReturnForm(p => ({ ...p, notes: e.target.value }))} placeholder="Condition notes, damage description…" />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="secondary" onClick={() => { setReturnTarget(null); }}>Back</Button>
              <Button type="submit" loading={saving}>Confirm Return</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
