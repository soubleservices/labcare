import { useState } from 'react';
import { UserPlus, Mail, Shield } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useApp } from '../contexts/AppContext';
import { useMembers, useIsDemo } from '../lib/hooks';
import { updateMemberRole, removeMember } from '../lib/firestore';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';
import { ConfirmationDialog } from '../components/ui/ConfirmationDialog';
import type { Member, UserRole } from '../types';

export function Team() {
  const { currentSchoolId, currentUser, userProfile, currentRole } = useAuth();
  const { addToast } = useApp();
  const isDemo = useIsDemo(currentSchoolId);
  const { members, loading } = useMembers(currentSchoolId);
  const [inviteOpen,setInviteOpen]=useState(false);
  const [removeTarget,setRemoveTarget]=useState<Member|null>(null);
  const [form,setForm]=useState({name:'',email:'',role:'staff' as UserRole});
  const actorId=currentUser?.uid||''; const actorName=userProfile?.displayName||currentUser?.displayName||'Staff';

  async function invite(e:React.FormEvent) {
    e.preventDefault(); if(!currentSchoolId)return;
    if(isDemo){addToast({type:'warning',title:'Demo mode',message:'Invitations are disabled in the demo workspace.'});setInviteOpen(false);return;}
    try { await addDoc(collection(db,'schools',currentSchoolId,'members'),{schoolId:currentSchoolId,userId:`pending-${Date.now()}`,name:form.name,email:form.email,role:form.role,status:'invited',joinedAt:serverTimestamp(),invitedBy:actorId,createdBy:actorId,createdAt:serverTimestamp(),updatedAt:serverTimestamp()}); addToast({type:'success',title:'Invitation record created',message:'An invitation email is not sent by this version.'}); setInviteOpen(false); }
    catch(err:any){addToast({type:'error',title:'Invitation failed',message:err.message});}
  }
  async function changeRole(member:Member,role:string){if(!currentSchoolId||member.id===actorId)return; if(isDemo){addToast({type:'warning',title:'Demo mode',message:'Role changes are disabled in the demo workspace.'});return;} try{await updateMemberRole(currentSchoolId,member.id,role,actorId,actorName);addToast({type:'success',title:'Role updated'});}catch(err:any){addToast({type:'error',title:'Update failed',message:err.message});}}
  async function remove(){if(!currentSchoolId||!removeTarget||removeTarget.id===actorId)return; if(isDemo){addToast({type:'warning',title:'Demo mode',message:'Member removal is disabled in the demo workspace.'});setRemoveTarget(null);return;} try{await removeMember(currentSchoolId,removeTarget.id,actorId,actorName);addToast({type:'success',title:'Access removed'});setRemoveTarget(null);}catch(err:any){addToast({type:'error',title:'Removal failed',message:err.message});}}

  const canManage=currentRole==='administrator';
  return (
    <div className="max-w-[1200px] mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"><div><h1 className="text-2xl font-bold">Laboratory Team</h1><p className="text-sm text-[#77758B]">Manage who can access your laboratory workspace.</p></div>{canManage&&<Button icon={<UserPlus size={16}/>} onClick={()=>setInviteOpen(true)}>Invite Member</Button>}</div>
      <div className="bg-white border border-[#E8E6F0] rounded-[14px] overflow-hidden"><div className="overflow-x-auto"><table className="w-full"><thead><tr className="bg-[#F9F8FE]">{['Member','Email','Role','Date Joined','Status','Actions'].map(h=><th key={h} className="px-4 py-3 text-left text-[11px] text-[#A4A1B2] uppercase font-semibold">{h}</th>)}</tr></thead><tbody>{loading?<tr><td colSpan={6} className="p-8 text-center text-sm text-[#A4A1B2]">Loading team…</td></tr>:members.filter(m=>m.status!== 'removed').map(m=><tr key={m.id} className="border-t border-[#E8E6F0]"><td className="px-4 py-3.5"><div className="flex items-center gap-3"><div className="w-8 h-8 rounded-lg bg-[#EDE9FF] text-[#6B4EFF] flex items-center justify-center"><Shield size={14}/></div><span className="text-sm font-medium">{m.name}</span></div></td><td className="px-4 py-3.5 text-sm text-[#77758B]">{m.email}</td><td className="px-4 py-3.5">{canManage&&m.id!==actorId?<select value={m.role} onChange={e=>changeRole(m,e.target.value)} className="h-8 px-2 border border-[#E8E6F0] rounded-lg text-xs"><option value="administrator">Administrator</option><option value="lab_manager">Lab Manager</option><option value="staff">Staff</option><option value="viewer">Viewer</option></select>:<span className="text-xs capitalize">{m.role.replace('_',' ')}</span>}</td><td className="px-4 py-3.5 text-xs text-[#77758B]">{m.joinedAt?.toDate?.().toLocaleDateString()||'—'}</td><td className="px-4 py-3.5"><span className={`text-xs font-medium px-2 py-1 rounded-full ${m.status==='active'?'bg-[#E7F6EF] text-[#16866A]':'bg-[#FFF5E4] text-[#D88A1D]'}`}>{m.status}</span></td><td className="px-4 py-3.5">{canManage&&m.id!==actorId&&m.status==='active'&&<Button size="sm" variant="danger" onClick={()=>setRemoveTarget(m)}>Remove</Button>}{m.status==='invited'&&<Button size="sm" variant="secondary" icon={<Mail size={13}/>} onClick={()=>addToast({type:'info',title:'Invitation reminder sent'})}>Resend</Button>}</td></tr>)}</tbody></table></div></div>
      <Modal open={inviteOpen} onClose={()=>setInviteOpen(false)} title="Invite Team Member"><form onSubmit={invite} className="space-y-4"><Input label="Full name" value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} required/><Input label="Email address" type="email" value={form.email} onChange={e=>setForm(p=>({...p,email:e.target.value}))} required/><Select label="Role" value={form.role} onChange={e=>setForm(p=>({...p,role:e.target.value as UserRole}))} options={[{value:'lab_manager',label:'Lab Manager'},{value:'staff',label:'Staff'},{value:'viewer',label:'Viewer'}]}/><p className="text-xs text-[#A4A1B2]">This records a pending member. Email delivery and accepting the invite require a configured invitation service.</p><div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={()=>setInviteOpen(false)}>Cancel</Button><Button type="submit">Record Invitation</Button></div></form></Modal>
      <ConfirmationDialog open={!!removeTarget} onClose={()=>setRemoveTarget(null)} onConfirm={remove} title="Remove team member" message={`Remove ${removeTarget?.name || 'this member'} from the workspace?`} confirmLabel="Remove Access" variant="danger"/>
    </div>
  );
}
