import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, ChevronRight, ArrowLeft } from 'lucide-react';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import type { OnboardingData } from '../types';

const LAB_TYPES = [
  { value: 'STEM Lab', label: 'STEM Lab' },
  { value: 'Robotics Lab', label: 'Robotics Lab' },
  { value: 'Science Lab', label: 'Science Lab' },
  { value: 'Electronics Lab', label: 'Electronics Lab' },
  { value: 'Computer Lab', label: 'Computer Lab' },
  { value: 'Makerspace', label: 'Makerspace' },
  { value: 'Other', label: 'Other' },
];

const ITEM_RANGES = [
  { value: '1-50', label: '1 – 50 items' },
  { value: '51-200', label: '51 – 200 items' },
  { value: '201-500', label: '201 – 500 items' },
  { value: '500+', label: 'More than 500 items' },
];

export function Onboarding() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [data, setData] = useState<Partial<OnboardingData>>({
    country: 'India',
  });

  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { setCurrentSchool } = useAuth();

  function update(field: keyof OnboardingData, value: string | number) {
    setData(prev => ({ ...prev, [field]: value }));
    setErrors(prev => { const e = { ...prev }; delete e[field]; return e; });
  }

  function validateStep1() {
    const e: Record<string, string> = {};
    if (!data.schoolName?.trim()) e.schoolName = 'School name is required';
    if (!data.schoolEmail?.trim()) e.schoolEmail = 'School email is required';
    if (!data.contactPerson?.trim()) e.contactPerson = 'Contact person name is required';
    if (!data.city?.trim()) e.city = 'City is required';
    if (!data.country?.trim()) e.country = 'Country is required';
    return e;
  }

  function validateStep2() {
    const e: Record<string, string> = {};
    if (!data.labName?.trim()) e.labName = 'Laboratory name is required';
    if (!data.labType) e.labType = 'Laboratory type is required';
    return e;
  }

  async function handleComplete() {
    if (!currentUser) return;
    setLoading(true);
    try {
      const schoolId = `school-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const labId = `lab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const userId = currentUser.uid;
      const displayName = currentUser.displayName || currentUser.email || 'Administrator';

      await setDoc(doc(db, 'schools', schoolId), {
        id: schoolId,
        name: data.schoolName,
        email: data.schoolEmail,
        contactPerson: data.contactPerson,
        city: data.city,
        state: data.state || '',
        country: data.country,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: userId,
        isDemo: false,
      });

      await setDoc(doc(db, 'schools', schoolId, 'labs', labId), {
        id: labId,
        schoolId,
        name: data.labName,
        type: data.labType,
        department: data.department || '',
        approximateItems: parseInt(String(data.approximateItems)) || 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: userId,
      });

      await setDoc(doc(db, 'schools', schoolId, 'members', userId), {
        id: userId,
        schoolId,
        userId,
        name: displayName,
        email: currentUser.email,
        role: 'administrator',
        status: 'active',
        joinedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: userId,
      });

      await setDoc(doc(db, 'users', userId), {
        uid: userId,
        email: currentUser.email,
        displayName,
        schoolId,
        updatedAt: serverTimestamp(),
      }, { merge: true });

      await setCurrentSchool(schoolId);
      setStep(3);
    } catch (err) {
      console.error(err);
      setErrors({ submit: 'Failed to create workspace. Please try again.' });
    } finally {
      setLoading(false);
    }
  }


  return (
    <div className="min-h-screen bg-[#F6F7FB] flex items-center justify-center p-4">
      <div className="w-full max-w-[520px]">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <img src="/logo-text.jpeg" alt="LabCare" className="h-[76px] w-[150px] object-cover object-center mix-blend-multiply" />
          <p className="text-[#A4A1B2] text-[10px] tracking-widest uppercase -mt-2">by <a href="https://souel.in" target="_blank" rel="noopener noreferrer" className="hover:text-[#6B4EFF] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#6B4EFF]">Souel</a></p>
        </div>

        {/* Progress */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {[1, 2, 3].map(s => (
            <React.Fragment key={s}>
              <div className={`flex items-center gap-2 ${s <= step ? 'opacity-100' : 'opacity-40'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-all
                  ${s < step ? 'bg-[#16866A] text-white' : s === step ? 'bg-[#6B4EFF] text-white' : 'bg-[#E8E6F0] text-[#A4A1B2]'}`}>
                  {s < step ? '✓' : s}
                </div>
                <span className={`text-xs font-medium hidden sm:block ${s === step ? 'text-[#1B1930]' : 'text-[#A4A1B2]'}`}>
                  {s === 1 ? 'School Info' : s === 2 ? 'Lab Setup' : 'Complete'}
                </span>
              </div>
              {s < 3 && <div className={`h-px w-8 ${s < step ? 'bg-[#16866A]' : 'bg-[#E8E6F0]'}`} />}
            </React.Fragment>
          ))}
        </div>

        <div className="bg-white rounded-[16px] border border-[#E8E6F0] p-8 shadow-sm">
          {/* Step 1: School Info */}
          {step === 1 && (
            <div>
              <h2 className="text-xl font-bold text-[#1B1930] mb-1">School information</h2>
              <p className="text-sm text-[#77758B] mb-6">Tell us about your school or organisation.</p>
              <div className="space-y-4">
                <Input
                  label="School name"
                  value={data.schoolName || ''}
                  onChange={e => update('schoolName', e.target.value)}
                  error={errors.schoolName}
                  placeholder="e.g. Greenfield Academy"
                  required
                />
                <Input
                  label="School email"
                  type="email"
                  value={data.schoolEmail || ''}
                  onChange={e => update('schoolEmail', e.target.value)}
                  error={errors.schoolEmail}
                  placeholder="lab@school.edu"
                  required
                />
                <Input
                  label="Contact person"
                  value={data.contactPerson || ''}
                  onChange={e => update('contactPerson', e.target.value)}
                  error={errors.contactPerson}
                  placeholder="Full name"
                  required
                />
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="City"
                    value={data.city || ''}
                    onChange={e => update('city', e.target.value)}
                    error={errors.city}
                    placeholder="City"
                    required
                  />
                  <Input
                    label="State"
                    value={data.state || ''}
                    onChange={e => update('state', e.target.value)}
                    placeholder="State / Province"
                  />
                </div>
                <Input
                  label="Country"
                  value={data.country || ''}
                  onChange={e => update('country', e.target.value)}
                  error={errors.country}
                  placeholder="Country"
                  required
                />
              </div>
              <Button
                fullWidth
                className="mt-6"
                onClick={() => {
                  const e = validateStep1();
                  if (Object.keys(e).length > 0) { setErrors(e); return; }
                  setStep(2);
                }}
                icon={<ChevronRight size={16} />}
                iconPosition="right"
              >
                Continue
              </Button>
            </div>
          )}

          {/* Step 2: Lab Info */}
          {step === 2 && (
            <div>
              <button onClick={() => setStep(1)} className="flex items-center gap-1 text-sm text-[#77758B] hover:text-[#1B1930] mb-5 transition-colors">
                <ArrowLeft size={15} /> Back
              </button>
              <h2 className="text-xl font-bold text-[#1B1930] mb-1">Laboratory information</h2>
              <p className="text-sm text-[#77758B] mb-6">Configure your first laboratory workspace.</p>
              <div className="space-y-4">
                <Input
                  label="Laboratory name"
                  value={data.labName || ''}
                  onChange={e => update('labName', e.target.value)}
                  error={errors.labName}
                  placeholder="e.g. STEM Innovation Lab"
                  required
                />
                <Select
                  label="Laboratory type"
                  value={data.labType || ''}
                  onChange={e => update('labType', e.target.value)}
                  error={errors.labType}
                  options={LAB_TYPES}
                  placeholder="Select type..."
                  required
                />
                <Input
                  label="Department"
                  value={data.department || ''}
                  onChange={e => update('department', e.target.value)}
                  placeholder="e.g. Science & Technology"
                />
                <Select
                  label="Approximate number of inventory items"
                  value={String(data.approximateItems || '')}
                  onChange={e => update('approximateItems', e.target.value)}
                  options={ITEM_RANGES}
                  placeholder="Select range..."
                />
              </div>
              {errors.submit && (
                <p className="mt-4 text-sm text-[#D84C5A] bg-[#FDECEF] rounded-[9px] p-3">{errors.submit}</p>
              )}
              <Button
                fullWidth
                className="mt-6"
                onClick={() => {
                  const e = validateStep2();
                  if (Object.keys(e).length > 0) { setErrors(e); return; }
                  handleComplete();
                }}
                loading={loading}
                icon={<ChevronRight size={16} />}
                iconPosition="right"
              >
                Create Workspace
              </Button>
            </div>
          )}

          {/* Step 3: Complete */}
          {step === 3 && (
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-[#E7F6EF] flex items-center justify-center mx-auto mb-4">
                <CheckCircle size={32} className="text-[#16866A]" />
              </div>
              <h2 className="text-xl font-bold text-[#1B1930] mb-2">Your laboratory is ready.</h2>
              <p className="text-sm text-[#77758B] mb-8 leading-relaxed">
                Your workspace has been created for <strong>{data.schoolName}</strong>. Start by adding your first inventory items.
              </p>
              <div className="space-y-3">
                <Button fullWidth onClick={() => navigate('/dashboard')}>
                  Go to Dashboard
                </Button>
                <Button fullWidth variant="secondary" onClick={() => navigate('/inventory/new')}>
                  Add First Equipment
                </Button>
              </div>
            </div>
          )}
        </div>

        <p className="text-center mt-5 text-xs text-[#A4A1B2]">Step {Math.min(step, 3)} of 3</p>
      </div>
    </div>
  );
}
