import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, updateDoc, collection, addDoc, deleteDoc, serverTimestamp, getDocs, query, where } from 'firebase/firestore';
import { sendPasswordResetEmail } from 'firebase/auth';
import { Building2, FlaskConical, Tag, MapPin, Bell, Download, UserRound } from 'lucide-react';
import { db, auth } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useApp } from '../contexts/AppContext';
import { useSchool, useLabs, useInventory, useConsumables, useMovements, useMaintenance, useIsDemo } from '../lib/hooks';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';

type SettingsTab = 'School Profile'|'Laboratory Details'|'Categories'|'Storage Locations'|'Notifications'|'Data Export'|'Account';
const tabs: {name:SettingsTab;icon:typeof Building2}[]=[{name:'School Profile',icon:Building2},{name:'Laboratory Details',icon:FlaskConical},{name:'Categories',icon:Tag},{name:'Storage Locations',icon:MapPin},{name:'Notifications',icon:Bell},{name:'Data Export',icon:Download},{name:'Account',icon:UserRound}];
const baseCategories=['Electronics','Robotics','Tools','Science Equipment','Computers','Safety Equipment','Consumables','Other'];

export function Settings() {
  const { currentSchoolId, currentUser, userProfile, currentRole, logOut } = useAuth();
  const { addToast } = useApp();
  const navigate = useNavigate();
  const isDemo = useIsDemo(currentSchoolId);
  const { school } = useSchool(currentSchoolId);
  const { labs } = useLabs(currentSchoolId);
  const { items } = useInventory(currentSchoolId);
  const { consumables } = useConsumables(currentSchoolId);
  const { movements } = useMovements(currentSchoolId);
  const { records } = useMaintenance(currentSchoolId);
  const [tab,setTab]=useState<SettingsTab>('School Profile');
  const [busy,setBusy]=useState(false);
  const [profile,setProfile]=useState({name:'',email:'',contactPerson:'',city:'',state:'',country:'',address:'',timeZone:'Asia/Kolkata'});
  const [lab,setLab]=useState({name:'',type:'STEM Lab',department:'',description:''});
  const [newCategory,setNewCategory]=useState('');
  const [newLocation,setNewLocation]=useState('');
  const [customCategories,setCustomCategories]=useState<string[]>([]);
  const [locations,setLocations]=useState<string[]>([]);
  const [notify,setNotify]=useState(()=> {
    const stored = currentUser ? localStorage.getItem(`labcare_notifications_${currentUser.uid}`) : null;
    if (!stored) return {lowStock:true,maintenance:true,overdue:true};
    try {
      const parsed = JSON.parse(stored) as Partial<{lowStock:boolean;maintenance:boolean;overdue:boolean}>;
      return {
        lowStock: typeof parsed.lowStock === 'boolean' ? parsed.lowStock : true,
        maintenance: typeof parsed.maintenance === 'boolean' ? parsed.maintenance : true,
        overdue: typeof parsed.overdue === 'boolean' ? parsed.overdue : true,
      };
    } catch {
      return {lowStock:true,maintenance:true,overdue:true};
    }
  });
  const administrator=currentRole==='administrator';

  useEffect(()=>{ if(school) setProfile({name:school.name||'',email:school.email||'',contactPerson:school.contactPerson||'',city:school.city||'',state:school.state||'',country:school.country||'',address:school.address||'',timeZone:school.timeZone||'Asia/Kolkata'}); },[school]);
  useEffect(()=>{ if(labs[0]) setLab({name:labs[0].name||'',type:labs[0].type||'STEM Lab',department:labs[0].department||'',description:labs[0].description||''}); },[labs]);
  useEffect(()=>{ if(currentUser) localStorage.setItem(`labcare_notifications_${currentUser.uid}`,JSON.stringify(notify)); },[currentUser,notify]);
  useEffect(()=>{ if(!currentSchoolId||isDemo)return; let active=true; const load=async()=>{try{const [cats,locs]=await Promise.all([getDocs(collection(db,'schools',currentSchoolId,'categories')),getDocs(collection(db,'schools',currentSchoolId,'storageLocations'))]);if(active){setCustomCategories(cats.docs.map(d=>String(d.data().name||'')));setLocations(locs.docs.map(d=>String(d.data().name||'')));}}catch(err:any){if(active)addToast({type:'error',title:'Unable to load settings',message:err.message});}};void load();return()=>{active=false;}; },[currentSchoolId,isDemo,addToast]);

  async function saveSchool(e:React.FormEvent){e.preventDefault();if(!currentSchoolId)return;if(!administrator){addToast({type:'error',title:'Administrator access required'});return;}if(isDemo){addToast({type:'warning',title:'Demo mode',message:'Settings are read-only in the demo workspace.'});return;}setBusy(true);try{await updateDoc(doc(db,'schools',currentSchoolId),{...profile,updatedAt:serverTimestamp()});addToast({type:'success',title:'School profile saved'});}catch(err:any){addToast({type:'error',title:'Save failed',message:err.message});}finally{setBusy(false);}}
  async function saveLab(e:React.FormEvent){e.preventDefault();if(!currentSchoolId||!labs[0])return;if(!administrator){addToast({type:'error',title:'Administrator access required'});return;}if(isDemo){addToast({type:'warning',title:'Demo mode',message:'Settings are read-only in the demo workspace.'});return;}setBusy(true);try{await updateDoc(doc(db,'schools',currentSchoolId,'labs',labs[0].id),{...lab,updatedAt:serverTimestamp()});addToast({type:'success',title:'Laboratory details saved'});}catch(err:any){addToast({type:'error',title:'Save failed',message:err.message});}finally{setBusy(false);}}
  async function addSetting(name:string,kind:'categories'|'storageLocations'){if(!currentSchoolId||!name.trim())return;if(!administrator){addToast({type:'error',title:'Administrator access required'});return;}if(isDemo){addToast({type:'warning',title:'Demo mode',message:'Settings are read-only in the demo workspace.'});return;}try{await addDoc(collection(db,'schools',currentSchoolId,kind),{schoolId:currentSchoolId,name:name.trim(),createdAt:serverTimestamp(),updatedAt:serverTimestamp(),createdBy:currentUser?.uid||''});if(kind==='categories')setCustomCategories(p=>[...p,name.trim()]);else setLocations(p=>[...p,name.trim()]);if(kind==='categories')setNewCategory('');else setNewLocation('');}catch(err:any){addToast({type:'error',title:'Could not add setting',message:err.message});}}
  async function removeSetting(name:string,kind:'categories'|'storageLocations'){if(!currentSchoolId||isDemo)return;if(!administrator){addToast({type:'error',title:'Administrator access required'});return;}try{const snap=await getDocs(query(collection(db,'schools',currentSchoolId,kind),where('name','==',name)));await Promise.all(snap.docs.map(d=>deleteDoc(d.ref)));if(kind==='categories')setCustomCategories(p=>p.filter(x=>x!==name));else setLocations(p=>p.filter(x=>x!==name));}catch(err:any){addToast({type:'error',title:'Could not remove setting',message:err.message});}}
  function exportData(){if(!administrator){addToast({type:'error',title:'Administrator access required'});return;}const data={school, labs, inventory:items, consumables, movements, maintenance:records};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='labcare-workspace-export.json';a.click();URL.revokeObjectURL(url);}
  async function signOutAccount(){await logOut();navigate('/login');}

  return <div className="max-w-[1200px] mx-auto space-y-5">
    <div><h1 className="text-2xl font-bold">Settings</h1><p className="text-sm text-[#77758B]">Manage your school workspace and preferences.</p></div>
    <div className="bg-white border border-[#E8E6F0] rounded-[14px] overflow-hidden">
      <div className="flex overflow-x-auto border-b border-[#E8E6F0]">{tabs.map(({name,icon:Icon})=><button key={name} onClick={()=>setTab(name)} className={`flex items-center gap-2 px-4 py-3 text-xs whitespace-nowrap ${tab===name?'text-[#6B4EFF] border-b-2 border-[#6B4EFF]':'text-[#77758B]'}`}><Icon size={15}/>{name}</button>)}</div>
      <div className="p-5 sm:p-6">
        {tab==='School Profile'&&<form onSubmit={saveSchool} className="max-w-2xl"><fieldset disabled={!administrator} className="space-y-4"><h2 className="font-semibold mb-4">School Profile</h2><Input label="School name" value={profile.name} onChange={e=>setProfile(p=>({...p,name:e.target.value}))}/><div className="grid sm:grid-cols-2 gap-4"><Input label="Contact email" type="email" value={profile.email} onChange={e=>setProfile(p=>({...p,email:e.target.value}))}/><Input label="Contact person" value={profile.contactPerson} onChange={e=>setProfile(p=>({...p,contactPerson:e.target.value}))}/><Input label="City" value={profile.city} onChange={e=>setProfile(p=>({...p,city:e.target.value}))}/><Input label="State" value={profile.state} onChange={e=>setProfile(p=>({...p,state:e.target.value}))}/><Input label="Country" value={profile.country} onChange={e=>setProfile(p=>({...p,country:e.target.value}))}/><Input label="Time zone" value={profile.timeZone} onChange={e=>setProfile(p=>({...p,timeZone:e.target.value}))}/></div><Input label="Address" value={profile.address} onChange={e=>setProfile(p=>({...p,address:e.target.value}))}/>{administrator&&<Button type="submit" loading={busy}>Save Profile</Button>}</fieldset></form>}
        {tab==='Laboratory Details'&&<form onSubmit={saveLab} className="max-w-2xl"><fieldset disabled={!administrator} className="space-y-4"><h2 className="font-semibold mb-4">Laboratory Details</h2><Input label="Laboratory name" value={lab.name} onChange={e=>setLab(p=>({...p,name:e.target.value}))}/><Select label="Laboratory type" value={lab.type} onChange={e=>setLab(p=>({...p,type:e.target.value as typeof lab.type}))} options={['STEM Lab','Robotics Lab','Science Lab','Electronics Lab','Computer Lab','Makerspace','Other'].map(v=>({value:v,label:v}))}/><Input label="Department" value={lab.department} onChange={e=>setLab(p=>({...p,department:e.target.value}))}/><Input label="Description" value={lab.description} onChange={e=>setLab(p=>({...p,description:e.target.value}))}/>{administrator&&<Button type="submit" loading={busy}>Save Laboratory</Button>}</fieldset></form>}
        {tab==='Categories'&&<div className="max-w-2xl"><h2 className="font-semibold mb-4">Inventory Categories</h2>{administrator&&<div className="flex gap-2 mb-4"><Input label="" value={newCategory} onChange={e=>setNewCategory(e.target.value)} placeholder="New category name"/><Button onClick={()=>addSetting(newCategory,'categories')}>Add</Button></div>}<div className="flex flex-wrap gap-2">{[...baseCategories,...customCategories].map(n=><span key={n} className="px-3 py-2 rounded-lg bg-[#F9F8FE] text-sm flex items-center gap-2">{n}{administrator&&customCategories.includes(n)&&<button aria-label={`Remove ${n}`} onClick={()=>removeSetting(n,'categories')} className="text-[#D84C5A]">×</button>}</span>)}</div></div>}
        {tab==='Storage Locations'&&<div className="max-w-2xl"><h2 className="font-semibold mb-4">Storage Locations</h2>{administrator&&<div className="flex gap-2 mb-4"><Input label="" value={newLocation} onChange={e=>setNewLocation(e.target.value)} placeholder="New location name"/><Button onClick={()=>addSetting(newLocation,'storageLocations')}>Add</Button></div>}<div className="flex flex-wrap gap-2">{locations.map(n=><span key={n} className="px-3 py-2 rounded-lg bg-[#F9F8FE] text-sm flex items-center gap-2">{n}{administrator&&<button aria-label={`Remove ${n}`} onClick={()=>removeSetting(n,'storageLocations')} className="text-[#D84C5A]">×</button>}</span>)}</div></div>}
        {tab==='Notifications'&&<div className="max-w-2xl space-y-4"><h2 className="font-semibold">Notifications</h2>{([['lowStock','Low stock alerts'],['maintenance','Maintenance reminders'],['overdue','Overdue return reminders']] as const).map(([key,label])=><label key={key} className="flex items-center justify-between p-4 border border-[#E8E6F0] rounded-xl"><span className="text-sm">{label}</span><input type="checkbox" checked={notify[key]} onChange={e=>setNotify(p=>({...p,[key]:e.target.checked}))} className="accent-[#6B4EFF]"/></label>)}<p className="text-xs text-[#A4A1B2]">Preferences are saved in this browser.</p></div>}
        {tab==='Data Export'&&<div className="max-w-2xl"><h2 className="font-semibold mb-2">Data Export</h2><p className="text-sm text-[#77758B] mb-5">Download a workspace snapshot containing inventory, consumables, movement and maintenance records.</p>{administrator?<Button icon={<Download size={15}/>} onClick={exportData}>Download Workspace Export</Button>:<p className="text-sm text-[#77758B]">Workspace export is available to administrators.</p>}</div>}
        {tab==='Account'&&<div className="max-w-2xl space-y-4"><h2 className="font-semibold">Account</h2><div className="bg-[#F9F8FE] rounded-xl p-4"><p className="text-sm font-medium">{userProfile?.displayName||currentUser?.displayName||'Account'}</p><p className="text-xs text-[#77758B]">{currentUser?.email||''}</p></div><div className="flex flex-wrap gap-3"><Button variant="secondary" onClick={()=>{if(!currentUser?.email)return;sendPasswordResetEmail(auth,currentUser.email).then(()=>addToast({type:'success',title:'Password reset email sent'})).catch(err=>addToast({type:'error',title:'Could not send reset email',message:err.message}));}}>Change Password</Button><Button variant="danger" onClick={signOutAccount}>Sign out</Button></div><p className="text-xs text-[#A4A1B2]">Account deletion requests must be handled by your workspace administrator.</p></div>}
      </div>
    </div>
  </div>;
}
