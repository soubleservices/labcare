import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowLeftRight, Wrench, Edit2, Archive } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useApp } from '../contexts/AppContext';
import { useInventoryItem, useMovements, useMaintenance, useIsDemo } from '../lib/hooks';
import { retireInventoryItem, updateInventoryItem } from '../lib/firestore';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmationDialog } from '../components/ui/ConfirmationDialog';
import type { ItemCondition } from '../types';

type Tab = 'overview' | 'movements' | 'maintenance';

export function EquipmentDetails() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const { currentSchoolId, currentUser, userProfile, currentRole } = useAuth();
  const { addToast } = useApp();
  const isDemo = useIsDemo(currentSchoolId);
  const canOperate = currentRole !== 'viewer';
  const { item, loading } = useInventoryItem(currentSchoolId, itemId);
  const { movements } = useMovements(currentSchoolId);
  const { records } = useMaintenance(currentSchoolId);
  const [tab, setTab] = useState<Tab>('overview');
  const [confirmRetire, setConfirmRetire] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({name:'',brand:'',quantity:0,unit:'pcs',storageLocation:'',condition:'Good' as ItemCondition,minimumThreshold:0,notes:''});

  if (loading) return <div className="max-w-[1200px] mx-auto p-8 text-sm text-[#77758B]">Loading equipment…</div>;
  if (!item) return <div className="max-w-[1200px] mx-auto"><EmptyState icon={Archive} title="Equipment not found" description="This item may have been removed or may not belong to this workspace." action={{label:'Back to Inventory',onClick:()=>navigate('/inventory')}}/></div>;
  const equipment = item;
  const itemMovements = movements.filter(m=>m.itemId===item.id);
  const itemMaintenance = records.filter(r=>r.itemId===item.id);
  const selectedItem = item;
  const actorId=currentUser?.uid||'';
  const actorName=userProfile?.displayName||currentUser?.displayName||'Staff';

  function openEdit() {
    setForm({name:equipment.name,brand:equipment.brand||'',quantity:equipment.quantity,unit:equipment.unit,storageLocation:equipment.storageLocation,condition:equipment.condition,minimumThreshold:equipment.minimumThreshold,notes:equipment.notes||''});
    setEditOpen(true);
  }

  async function saveEdit(event: React.FormEvent) {
    event.preventDefault();
    if (!currentSchoolId) return;
    if (isDemo) { addToast({type:'warning',title:'Demo mode',message:'Changes are not saved in the demo workspace.'}); setEditOpen(false); return; }
    const status = equipment.status === 'Retired' || equipment.status === 'Under Maintenance'
      ? equipment.status
      : form.quantity <= form.minimumThreshold ? 'Low Stock' : 'Available';
    setSaving(true);
    try {
      await updateInventoryItem(currentSchoolId,equipment.id,{...form,category:equipment.category,status},actorId,actorName);
      addToast({type:'success',title:'Equipment updated'}); setEditOpen(false);
    } catch (err:any) {
      addToast({type:'error',title:'Update failed',message:err.message});
    } finally { setSaving(false); }
  }

  async function retire() {
    if (!currentSchoolId) return;
    if (isDemo) { addToast({type:'warning',title:'Demo mode',message:'Changes are not saved in the demo workspace.'}); setConfirmRetire(false); return; }
    try { await retireInventoryItem(currentSchoolId,selectedItem.id,actorId,actorName); addToast({type:'success',title:'Equipment retired'}); setConfirmRetire(false); }
    catch(err:any) { addToast({type:'error',title:'Unable to retire equipment',message:err.message}); }
  }

  return (
    <div className="max-w-[1200px] mx-auto space-y-5">
      <button onClick={()=>navigate('/inventory')} className="flex items-center gap-2 text-sm text-[#77758B] hover:text-[#1B1930]"><ArrowLeft size={16}/>Back to Inventory</button>
      <div className="bg-white border border-[#E8E6F0] rounded-[14px] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div><p className="text-xs uppercase tracking-wide text-[#A4A1B2]">{item.itemCode} · {item.category}</p><h1 className="text-2xl font-bold mt-1">{item.name}</h1><p className="text-sm text-[#77758B] mt-1">{item.brand||'Unbranded'} · {item.storageLocation}</p><div className="flex gap-2 mt-3"><StatusBadge status={item.status}/><StatusBadge status={item.condition}/></div></div>
          {canOperate && <div className="flex flex-wrap gap-2"><Button variant="secondary" icon={<Edit2 size={15}/>} onClick={openEdit}>Edit</Button><Button variant="secondary" icon={<ArrowLeftRight size={15}/>} onClick={()=>navigate('/movements')}>Issue / Return</Button><Button variant="secondary" icon={<Wrench size={15}/>} onClick={()=>navigate('/maintenance')}>Maintenance</Button><Button variant="danger" icon={<Archive size={15}/>} onClick={()=>setConfirmRetire(true)} disabled={item.status==='Retired'}>Retire</Button></div>}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-7">
          {[['Quantity',`${item.quantity} ${item.unit}`],['Minimum threshold',item.minimumThreshold],['Added',item.createdAt?.toDate?.().toLocaleDateString()||'—'],['Last updated',item.updatedAt?.toDate?.().toLocaleDateString()||'—']].map(([label,value])=><div key={String(label)} className="bg-[#F9F8FE] rounded-xl p-4"><p className="text-xs text-[#77758B]">{label}</p><p className="text-sm font-semibold mt-1">{value}</p></div>)}
        </div>
      </div>
      <div className="bg-white border border-[#E8E6F0] rounded-[14px] overflow-hidden">
        <div className="flex gap-2 border-b border-[#E8E6F0] px-4 pt-3">{(['overview','movements','maintenance'] as const).map(t=><button key={t} onClick={()=>setTab(t)} className={`px-3 py-2 text-sm capitalize ${tab===t?'text-[#6B4EFF] border-b-2 border-[#6B4EFF]':'text-[#77758B]'}`}>{t==='movements'?'Movement History':t==='maintenance'?'Maintenance History':'Overview'}</button>)}</div>
        <div className="p-5">
          {tab==='overview'&&<div><h2 className="text-[15px] font-semibold mb-2">Equipment notes</h2><p className="text-sm text-[#77758B] whitespace-pre-wrap">{item.notes||'No notes have been added.'}</p></div>}
          {tab==='movements'&&(itemMovements.length?<div className="space-y-3">{itemMovements.map(m=><div key={m.id} className="flex items-center justify-between border-b border-[#E8E6F0] pb-3"><div><p className="text-sm font-medium">{m.type==='issue'?'Issued':'Returned'} · {m.quantity} {item.unit}</p><p className="text-xs text-[#77758B]">{m.issuedTo} · {m.session}</p></div><StatusBadge status={m.status}/></div>)}</div>:<p className="text-sm text-[#A4A1B2]">No movement history.</p>)}
          {tab==='maintenance'&&(itemMaintenance.length?<div className="space-y-3">{itemMaintenance.map(r=><div key={r.id} className="flex items-center justify-between border-b border-[#E8E6F0] pb-3"><div><p className="text-sm font-medium">{r.type}</p><p className="text-xs text-[#77758B]">{r.description}</p></div><StatusBadge status={r.status}/></div>)}</div>:<p className="text-sm text-[#A4A1B2]">No maintenance history.</p>)}
        </div>
      </div>
      {canOperate && <Modal open={editOpen} onClose={()=>setEditOpen(false)} title="Edit Equipment">
        <form onSubmit={saveEdit} className="space-y-4">
          <Input label="Equipment name" value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} required/>
          <Input label="Brand / Manufacturer" value={form.brand} onChange={e=>setForm(p=>({...p,brand:e.target.value}))}/>
          <div className="grid grid-cols-2 gap-4"><Input label="Quantity" type="number" min={0} value={String(form.quantity)} onChange={e=>setForm(p=>({...p,quantity:Number(e.target.value)}))} required/><Input label="Unit" value={form.unit} onChange={e=>setForm(p=>({...p,unit:e.target.value}))} required/></div>
          <Input label="Storage location" value={form.storageLocation} onChange={e=>setForm(p=>({...p,storageLocation:e.target.value}))} required/>
          <Select label="Condition" value={form.condition} onChange={e=>setForm(p=>({...p,condition:e.target.value as ItemCondition}))} options={(['New','Good','Fair','Needs Repair','Unusable'] as ItemCondition[]).map(v=>({value:v,label:v}))}/>
          <Input label="Minimum stock threshold" type="number" min={0} value={String(form.minimumThreshold)} onChange={e=>setForm(p=>({...p,minimumThreshold:Number(e.target.value)}))}/>
          <Input label="Notes" value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))}/>
          <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={()=>setEditOpen(false)}>Cancel</Button><Button type="submit" loading={saving}>Save Changes</Button></div>
        </form>
      </Modal>}
      {canOperate && <ConfirmationDialog open={confirmRetire} onClose={()=>setConfirmRetire(false)} onConfirm={retire} title="Retire equipment" message={`Retire ${item.name}? It will remain in the records but won't be available for issue.`} confirmLabel="Retire Item" variant="danger"/>}
    </div>
  );
}
