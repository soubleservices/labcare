import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { DEMO_SCHOOL_ID } from '../../lib/demo-data';

const localGuestMode = import.meta.env.VITE_GUEST_MODE === 'true';

export function ProtectedRoute({ children, requiresWorkspace = false }: { children: React.ReactNode; requiresWorkspace?: boolean }) {
  const { currentUser, currentMember, currentSchoolId, emailVerified, workspaceError, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F7FB] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 rounded-xl bg-[#6B4EFF] flex items-center justify-center mx-auto mb-4 animate-pulse">
            <div className="w-6 h-6 bg-white/50 rounded" />
          </div>
          <p className="text-sm text-[#77758B]">Loading LabCare…</p>
        </div>
      </div>
    );
  }

  if (localGuestMode && currentSchoolId !== DEMO_SCHOOL_ID) {
    return <Navigate to="/" replace />;
  }

  if (!currentUser && !(localGuestMode && currentSchoolId === DEMO_SCHOOL_ID)) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (currentUser && !emailVerified) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (workspaceError) {
    return (
      <div className="min-h-screen bg-[#F6F7FB] flex items-center justify-center p-6">
        <p role="alert" className="max-w-md text-center text-sm text-[#D84C5A]">{workspaceError}</p>
      </div>
    );
  }

  if (requiresWorkspace && (!currentSchoolId || (currentSchoolId !== DEMO_SCHOOL_ID && currentMember?.status !== 'active'))) {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
}
