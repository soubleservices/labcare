import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  signInAnonymously,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import type { UserProfile, Member, UserRole } from '../types';
import { DEMO_SCHOOL_ID } from '../lib/demo-data';

interface AuthContextType {
  currentUser: User | null;
  userProfile: UserProfile | null;
  currentMember: Member | null;
  currentSchoolId: string | null;
  currentRole: UserRole | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInDemo: () => Promise<void>;
  enterLocalDemo: () => Promise<void>;
  logOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  setCurrentSchool: (schoolId: string) => Promise<void>;
  refreshMember: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const localGuestMode = import.meta.env.DEV && import.meta.env.VITE_GUEST_MODE === 'true';

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [currentMember, setCurrentMember] = useState<Member | null>(null);
  const [currentSchoolId, setCurrentSchoolId] = useState<string | null>(localGuestMode ? DEMO_SCHOOL_ID : null);
  const [currentRole, setCurrentRole] = useState<UserRole | null>(localGuestMode ? 'viewer' : null);
  const [loading, setLoading] = useState(!localGuestMode);

  useEffect(() => {
    if (localGuestMode) return;

    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const profileRef = doc(db, 'users', user.uid);
        const snap = await getDoc(profileRef);
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        }
        // Load saved school preference
        const savedSchool = localStorage.getItem(`labcare_school_${user.uid}`);
        if (savedSchool) {
          setCurrentSchoolId(savedSchool);
          await loadMember(user.uid, savedSchool);
        }
      } else {
        setUserProfile(null);
        setCurrentMember(null);
        setCurrentSchoolId(null);
        setCurrentRole(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  async function loadMember(userId: string, schoolId: string) {
    if (schoolId === DEMO_SCHOOL_ID) {
      const now = Timestamp.now();
      const demoMember: Member = {
        id: userId,
        schoolId,
        userId,
        name: 'Demo visitor',
        email: '',
        role: 'viewer',
        status: 'active',
        joinedAt: now,
        createdAt: now,
        updatedAt: now,
      };
      setCurrentMember(demoMember);
      setCurrentRole('viewer');
      return;
    }

    try {
      const memberRef = doc(db, 'schools', schoolId, 'members', userId);
      const snap = await getDoc(memberRef);
      if (snap.exists()) {
        const member = snap.data() as Member;
        setCurrentMember(member);
        setCurrentRole(member.role);
      } else {
        setCurrentMember(null);
        setCurrentRole(null);
      }
    } catch {
      // Not a member of this school
    }
  }

  async function signIn(email: string, password: string) {
    await signInWithEmailAndPassword(auth, email, password);
  }

  async function signUp(email: string, password: string, name: string) {
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(user, { displayName: name });
    await setDoc(doc(db, 'users', user.uid), {
      uid: user.uid,
      email: user.email,
      displayName: name,
      photoURL: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  async function signInWithGoogle() {
    const provider = new GoogleAuthProvider();
    const { user } = await signInWithPopup(auth, provider);
    const profileRef = doc(db, 'users', user.uid);
    const snap = await getDoc(profileRef);
    if (!snap.exists()) {
      await setDoc(profileRef, {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }

  async function signInDemo() {
    const { user } = await signInAnonymously(auth);
    localStorage.setItem(`labcare_school_${user.uid}`, DEMO_SCHOOL_ID);
    setCurrentUser(user);
    setUserProfile(null);
    setCurrentSchoolId(DEMO_SCHOOL_ID);
    await loadMember(user.uid, DEMO_SCHOOL_ID);
  }

  async function enterLocalDemo() {
    if (!import.meta.env.DEV || import.meta.env.VITE_GUEST_MODE !== 'true') {
      throw new Error('Local guest mode is only available when enabled in development.');
    }

    const now = Timestamp.now();
    const guestId = 'local-demo-guest';
    setCurrentUser(null);
    setUserProfile(null);
    setCurrentSchoolId(DEMO_SCHOOL_ID);
    setCurrentMember({
      id: guestId,
      schoolId: DEMO_SCHOOL_ID,
      userId: guestId,
      name: 'Local guest',
      email: '',
      role: 'viewer',
      status: 'active',
      joinedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    setCurrentRole('viewer');
  }

  async function logOut() {
    if (currentUser) {
      localStorage.removeItem(`labcare_school_${currentUser.uid}`);
    }
    await signOut(auth);
    setCurrentMember(null);
    setCurrentSchoolId(null);
    setCurrentRole(null);
  }

  async function resetPassword(email: string) {
    await sendPasswordResetEmail(auth, email);
  }

  async function setCurrentSchool(schoolId: string) {
    setCurrentSchoolId(schoolId);
    setCurrentMember(null);
    setCurrentRole(null);
    if (currentUser) {
      localStorage.setItem(`labcare_school_${currentUser.uid}`, schoolId);
      await loadMember(currentUser.uid, schoolId);
    }
  }

  async function refreshMember() {
    if (currentUser && currentSchoolId) {
      await loadMember(currentUser.uid, currentSchoolId);
    }
  }

  const value: AuthContextType = {
    currentUser,
    userProfile,
    currentMember,
    currentSchoolId,
    currentRole,
    loading,
    signIn,
    signUp,
    signInWithGoogle,
    signInDemo,
    enterLocalDemo,
    logOut,
    resetPassword,
    setCurrentSchool,
    refreshMember,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
