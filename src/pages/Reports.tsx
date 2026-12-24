import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { useInventory, useMovements, useConsumables, useMaintenance } from '../lib/hooks';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';

const COLORS = ['#6B4EFF','#4387D8','#16866A','#D88A1D','#D84C5A','#A99AFF'];

export function Reports() {
  const { currentSchoolId } = useAuth();
  const { items } = useInventory(currentSchoolId);
  const { movements } = useMovements(currentSchoolId);
  const { consumables } = useConsumables(currentSchoolId);
  const { records: maintenance } = useMaintenance(currentSchoolId);
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');

  const categories = useMemo(() => {
    const counts: Record<string, number> = {};
    items.filter(i => (!category || i.category === category) && (!status || i.status === status)).forEach(i => counts[i.category] = (counts[i.category]||0)+1);
    return Object.entries(counts).map(([name,value])=>({name,value}));
  }, [items, category, status]);
  const movementData = useMemo(() => {
    const counts: Record<string, number> = {};
    movements.forEach(m => { const d=m.issueDate.toDate(); const key=d.toLocaleDateString(undefined,{month:'short',day:'numeric'}); counts[key]=(counts[key]||0)+m.quantity; });
    return Object.entries(counts).map(([name,value])=>({name,value}));
  }, [movements]);

  function exportCSV() {
    const rows = [['Type','Name','Quantity','Status'], ...items.map(i=>['Inventory',i.name,i.quantity,i.status]), ...consumables.map(c=>['Consumable',c.name,c.quantity,c.status])];
    const csv = rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'})); const a=document.createElement('a'); a.href=url; a.download='labcare-report.csv'; a.click(); URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-[1200px] mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"><div><h1 className="text-2xl font-bold">Laboratory Reports</h1><p className="text-sm text-[#77758B]">Understand how your laboratory resources are being used.</p></div><div className="flex gap-2"><Button variant="secondary" icon={<Printer size={16}/>} onClick={()=>window.print()}>Printable Report</Button><Button icon={<Download size={16}/>} onClick={exportCSV}>Export CSV</Button></div></div>
      <div className="bg-white border border-[#E8E6F0] rounded-[14px] p-4 flex flex-wrap gap-3">
        <Select label="" value={category} onChange={e=>setCategory(e.target.value)} options={[...new Set(items.map(i=>i.category))].map(v=>({value:v,label:v}))} placeholder="All categories"/>
        <Select label="" value={status} onChange={e=>setStatus(e.target.value)} options={['Available','In Use','Low Stock','Under Maintenance','Retired'].map(v=>({value:v,label:v}))} placeholder="All statuses"/>
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E8E6F0] rounded-[14px] p-5"><h2 className="text-[15px] font-semibold mb-4">Category Distribution</h2><div className="h-64">{categories.length?<ResponsiveContainer><PieChart><Pie data={categories} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>{categories.map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer>:<p className="h-full flex items-center justify-center text-sm text-[#A4A1B2]">No inventory data</p>}</div></div>
        <div className="bg-white border border-[#E8E6F0] rounded-[14px] p-5"><h2 className="text-[15px] font-semibold mb-4">Equipment Movement</h2><div className="h-64">{movementData.length?<ResponsiveContainer><BarChart data={movementData}><CartesianGrid strokeDasharray="3 3" stroke="#E8E6F0"/><XAxis dataKey="name" tick={{fontSize:11}}/><YAxis tick={{fontSize:11}}/><Tooltip/><Bar dataKey="value" fill="#6B4EFF" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer>:<p className="h-full flex items-center justify-center text-sm text-[#A4A1B2]">No movement data</p>}</div></div>
      </div>
      <div className="grid sm:grid-cols-3 gap-4">
        {[['Inventory Summary',items.length,'items'],['Consumable Usage',consumables.reduce((n,c)=>n+c.quantity,0),'units available'],['Maintenance Activity',maintenance.length,'records']].map(([title,value,unit])=><div key={String(title)} className="bg-white border border-[#E8E6F0] rounded-[14px] p-5"><p className="text-xs text-[#77758B]">{title}</p><p className="text-[28px] font-bold mt-1">{value}</p><p className="text-xs text-[#A4A1B2] mt-1">{unit}</p></div>)}
      </div>
      <div className="bg-white border border-[#E8E6F0] rounded-[14px] p-5"><h2 className="text-[15px] font-semibold mb-4">Low Stock Report</h2><div className="overflow-x-auto"><table className="w-full"><thead><tr>{['Item','Category','Available','Minimum','Status'].map(h=><th key={h} className="px-3 py-2 text-left text-[11px] text-[#A4A1B2] uppercase">{h}</th>)}</tr></thead><tbody>{items.filter(i=>i.status==='Low Stock').map(i=><tr key={i.id} className="border-t border-[#E8E6F0]"><td className="px-3 py-3 text-sm">{i.name}</td><td className="px-3 py-3 text-sm text-[#77758B]">{i.category}</td><td className="px-3 py-3 text-sm">{i.quantity}</td><td className="px-3 py-3 text-sm">{i.minimumThreshold}</td><td className="px-3 py-3 text-xs text-[#D88A1D]">{i.status}</td></tr>)}</tbody></table>{items.filter(i=>i.status==='Low Stock').length===0&&<p className="text-sm text-[#A4A1B2] text-center py-8">No low-stock items.</p>}</div></div>
    </div>
  );
}
