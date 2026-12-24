import { useMemo, useState } from 'react';
import { Wrench, Plus, CheckCircle2, Search } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { useApp } from '../contexts/AppContext';
import { useMaintenance, useInventory, useIsDemo } from '../lib/hooks';
import { addMaintenanceRecord, updateMaintenanceRecord } from '../lib/firestore';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import type { MaintenanceType } from '../types';

export function Maintenance() {
  const { currentSchoolId, currentUser, userProfile, currentRole } = useAuth();
  const { addToast } = useApp();
  const isDemo = useIsDemo(currentSchoolId);
  const canOperate = currentRole !== 'viewer';
  const { records, loading } = useMaintenance(currentSchoolId);
  const { items } = useInventory(currentSchoolId);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ itemId: '', type: 'Routine Inspection' as MaintenanceType, description: '', assignedTo: '', scheduledDate: '', dueDate: '', cost: '', notes: '' });
  const actorId = currentUser?.uid || '';
  const actorName = userProfile?.displayName || currentUser?.displayName || 'Staff';
  const filtered = useMemo(() => records.filter(r => `${r.itemName} ${r.type} ${r.assignedTo}`.toLowerCase().includes(search.toLowerCase())), [records, search]);
  const stats = [
    ['Total Records', records.length],
    ['Due Soon', records.filter(r => r.status === 'Scheduled').length],
    ['Overdue', records.filter(r => r.status === 'Overdue').length],
    ['Completed', records.filter(r => r.status === 'Completed').length],
  ];

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!currentSchoolId || !form.itemId) return;
    if (isDemo) { addToast({ type:'warning', title:'Demo mode', message:'Changes are not saved in the demo workspace.' }); setOpen(false); return; }
    const item = items.find(i => i.id === form.itemId);
    if (!item) return;
    setSaving(true);
    try {
      await addMaintenanceRecord(currentSchoolId, {
        schoolId: currentSchoolId, labId: item.labId, itemId: item.id, itemName: item.name,
        type: form.type, description: form.description, assignedTo: form.assignedTo,
        scheduledDate: Timestamp.fromDate(new Date(form.scheduledDate)), dueDate: Timestamp.fromDate(new Date(form.dueDate)),
        status: 'Scheduled', cost: form.cost ? Number(form.cost) : undefined, notes: form.notes, createdBy: actorId,
      }, actorId, actorName);
      addToast({ type:'success', title:'Maintenance record created' }); setOpen(false);
    } catch (err: any) { addToast({ type:'error', title:'Creation failed', message:err.message }); }
    finally { setSaving(false); }
  }

  async function complete(recordId: string, itemId: string) {
    if (!currentSchoolId) return;
    if (isDemo) { addToast({ type:'warning', title:'Demo mode', message:'Changes are not saved in the demo workspace.' }); return; }
    try {
      await updateMaintenanceRecord(currentSchoolId, recordId, { status:'Completed', completedDate: Timestamp.now(), notes:'Completed' }, itemId, actorId, actorName);
      addToast({ type:'success', title:'Maintenance completed' });
    } catch (err: any) { addToast({ type:'error', title:'Update failed', message:err.message }); }
  }

  return (
    <div className="max-w-[1200px] mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"><div><h1 className="text-2xl font-bold">Maintenance & Repairs</h1><p className="text-sm text-[#77758B]">Keep track of equipment condition and maintenance schedules.</p></div>{canOperate&&<Button icon={<Plus size={16}/>} onClick={()=>setOpen(true)}>Create Record</Button>}</div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{stats.map(([label,value]) => <div key={String(label)} className="bg-white border border-[#E8E6F0] rounded-[14px] p-5"><p className="text-xs text-[#77758B]">{label}</p><p className="text-[28px] font-bold mt-1">{value}</p></div>)}</div>
      <div className="bg-white border border-[#E8E6F0] rounded-[14px] overflow-hidden">
        <div className="p-4 border-b border-[#E8E6F0] relative"><Search size={15} className="absolute left-7 top-1/2 -translate-y-1/2 text-[#A4A1B2]"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search maintenance…" className="h-10 pl-9 pr-4 border border-[#E8E6F0] rounded-[9px] text-sm w-full sm:w-72"/></div>
        <div className="overflow-x-auto"><table className="w-full"><thead><tr className="bg-[#F9F8FE]">{['Equipment','Type','Reported','Due','Assigned','Status','Action'].map(h=><th key={h} className="px-4 py-3 text-left text-[11px] text-[#A4A1B2] uppercase font-semibold">{h}</th>)}</tr></thead><tbody>
          {loading ? <tr><td colSpan={7} className="p-6 text-center text-sm text-[#A4A1B2]">Loading records…</td></tr> : filtered.length===0 ? <tr><td colSpan={7}><EmptyState icon={Wrench} title="No maintenance records" description="Create a record when equipment needs repair or inspection." action={canOperate?{label:'Create Record',onClick:()=>setOpen(true)}:undefined}/></td></tr> :
          filtered.map(r => <tr key={r.id} className="border-t border-[#E8E6F0]"><td className="px-4 py-3.5 text-sm font-medium">{r.itemName}</td><td className="px-4 py-3.5 text-sm text-[#77758B]">{r.type}</td><td className="px-4 py-3.5 text-xs text-[#77758B]">{r.scheduledDate.toDate().toLocaleDateString()}</td><td className="px-4 py-3.5 text-xs text-[#77758B]">{r.dueDate.toDate().toLocaleDateString()}</td><td className="px-4 py-3.5 text-sm text-[#77758B]">{r.assignedTo}</td><td className="px-4 py-3.5"><StatusBadge status={r.status}/></td><td className="px-4 py-3.5">{canOperate&&r.status!=='Completed'&&<Button size="sm" variant="secondary" icon={<CheckCircle2 size={13}/>} onClick={()=>complete(r.id,r.itemId)}>Complete</Button>}</td></tr>)}
        </tbody></table></div>
      </div>
      <Modal open={open} onClose={()=>setOpen(false)} title="Create Maintenance Record"><form onSubmit={create} className="space-y-4">
        <Select label="Equipment" value={form.itemId} onChange={e=>setForm(p=>({...p,itemId:e.target.value}))} options={items.map(i=>({value:i.id,label:i.name}))} required/>
        <Select label="Maintenance type" value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value as MaintenanceType}))} options={['Routine Inspection','Repair','Calibration','Cleaning','Replacement','Other'].map(v=>({value:v,label:v}))}/>
        <Input label="Description" value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} required/>
        <Input label="Assigned staff" value={form.assignedTo} onChange={e=>setForm(p=>({...p,assignedTo:e.target.value}))} required/>
        <div className="grid grid-cols-2 gap-4"><Input label="Scheduled date" type="date" value={form.scheduledDate} onChange={e=>setForm(p=>({...p,scheduledDate:e.target.value}))} required/><Input label="Due date" type="date" value={form.dueDate} onChange={e=>setForm(p=>({...p,dueDate:e.target.value}))} required/></div>
        <Input label="Cost (optional)" type="number" min={0} value={form.cost} onChange={e=>setForm(p=>({...p,cost:e.target.value}))}/>
        <Input label="Notes" value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))}/>
        <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={()=>setOpen(false)}>Cancel</Button><Button type="submit" loading={saving}>Create Record</Button></div>
      </form></Modal>
    </div>
  );
}
