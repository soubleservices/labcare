import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  getIdToken,
  reload,
  signInAnonymously,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, Timestamp, where } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import type { UserProfile, Member, UserRole } from '../types';
import { DEMO_SCHOOL_ID } from '../lib/demo-data';

interface AuthContextType {
  currentUser: User | null;
  userProfile: UserProfile | null;
  currentMember: Member | null;
  currentSchoolId: string | null;
  currentRole: UserRole | null;
  emailVerified: boolean;
  workspaceError: string | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  resendVerification: (email: string, password: string) => Promise<boolean>;
  refreshEmailVerification: () => Promise<boolean>;
  signInWithGoogle: () => Promise<void>;
  signInDemo: () => Promise<void>;
  enterLocalDemo: () => Promise<void>;
  logOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  setCurrentSchool: (schoolId: string) => Promise<void>;
  refreshMember: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const localGuestMode = import.meta.env.VITE_GUEST_MODE === 'true';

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
  const [emailVerified, setEmailVerified] = useState(true);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!localGuestMode);

  useEffect(() => {
    if (localGuestMode) return;

    const unsub = onAuthStateChanged(auth, (user) => {
      void syncUser(user).catch((error: unknown) => {
        console.error('Failed to restore the signed-in user workspace.', error);
        setWorkspaceError('Could not load your workspace. Check your connection or Firebase access, then reload.');
        setLoading(false);
      });
    });
    return unsub;
  }, []);

  function needsEmailVerification(user: User) {
    return user.providerData.some(provider => provider.providerId === 'password') && !user.emailVerified;
  }

  function clearWorkspaceState() {
    setUserProfile(null);
    setCurrentMember(null);
    setCurrentSchoolId(null);
    setCurrentRole(null);
  }

  async function syncUser(user: User | null) {
    setLoading(true);
    setWorkspaceError(null);
    setCurrentUser(user);

    if (!user) {
      clearWorkspaceState();
      setEmailVerified(true);
      setLoading(false);
      return;
    }

    const requiresVerification = needsEmailVerification(user);
    setEmailVerified(!requiresVerification);
    if (requiresVerification) {
      clearWorkspaceState();
      setLoading(false);
      return;
    }

    try {
      const profileRef = doc(db, 'users', user.uid);
      const profileSnapshot = await getDoc(profileRef);
      const profile = profileSnapshot.exists() ? profileSnapshot.data() as UserProfile : null;
      if (profile) setUserProfile(profile);

      const savedSchoolIds = [
        profile?.schoolId,
        localStorage.getItem(`labcare_school_${user.uid}`) || undefined,
      ].filter((schoolId): schoolId is string => Boolean(schoolId));

      let schoolId: string | null = null;
      for (const savedSchoolId of [...new Set(savedSchoolIds)]) {
        const member = await loadMember(user.uid, savedSchoolId);
        if (member?.status === 'active') {
          schoolId = savedSchoolId;
          break;
        }
      }

      if (!schoolId) {
        const ownedSchools = await getDocs(query(
          collection(db, 'schools'),
          where('createdBy', '==', user.uid),
        ));

        for (const ownedSchool of ownedSchools.docs) {
          const member = await loadMember(user.uid, ownedSchool.id);
          if (member?.status === 'active') {
            schoolId = ownedSchool.id;
            break;
          }

          if (!member) {
            const now = serverTimestamp();
            await setDoc(doc(db, 'schools', ownedSchool.id, 'members', user.uid), {
              id: user.uid,
              schoolId: ownedSchool.id,
              userId: user.uid,
              name: user.displayName || user.email || 'Administrator',
              email: user.email || '',
              role: 'administrator',
              status: 'active',
              joinedAt: now,
              createdAt: now,
              updatedAt: now,
              createdBy: user.uid,
            });
            schoolId = ownedSchool.id;
            await loadMember(user.uid, schoolId);
            break;
          }
        }
      }

      if (schoolId) {
        localStorage.setItem(`labcare_school_${user.uid}`, schoolId);
        setCurrentSchoolId(schoolId);
        await setDoc(profileRef, { schoolId, updatedAt: serverTimestamp() }, { merge: true });
        setUserProfile(current => current ? { ...current, schoolId } : current);
      } else {
        localStorage.removeItem(`labcare_school_${user.uid}`);
        setCurrentSchoolId(null);
        setCurrentMember(null);
        setCurrentRole(null);
      }
    } finally {
      setLoading(false);
    }
  }

  const verificationActionSettings = {
    url: `${window.location.origin}/login?verified=1`,
    handleCodeInApp: false,
  };

  async function sendVerificationEmail(user: User) {
    await sendEmailVerification(user, verificationActionSettings);
  }

  async function loadMember(userId: string, schoolId: string): Promise<Member | null> {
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
      return demoMember;
    }

    const memberRef = doc(db, 'schools', schoolId, 'members', userId);
    const snap = await getDoc(memberRef);
    if (!snap.exists()) {
      setCurrentMember(null);
      setCurrentRole(null);
      return null;
    }

    const member = snap.data() as Member;
    setCurrentMember(member);
    setCurrentRole(member.role);
    return member;
  }

  async function signIn(email: string, password: string) {
    setLoading(true);
    try {
      const { user } = await signInWithEmailAndPassword(auth, email, password);
      await reload(user);
      if (needsEmailVerification(user)) {
        await signOut(auth);
        const error = new Error('Verify your email address before signing in.');
        Object.assign(error, { code: 'auth/email-not-verified' });
        throw error;
      }
      await syncUser(user);
    } catch (error) {
      if (auth.currentUser && needsEmailVerification(auth.currentUser)) {
        await signOut(auth);
      }
      setLoading(false);
      throw error;
    }
  }

  async function signUp(email: string, password: string, name: string) {
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    try {
      await updateProfile(user, { displayName: name });
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: user.email,
        displayName: name,
        photoURL: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      await syncUser(user);
      throw error;
    }

    try {
      await sendVerificationEmail(user);
    } catch {
      await syncUser(user);
      const error = new Error('The account was created, but the verification email could not be sent.');
      Object.assign(error, { code: 'auth/verification-email-send-failed' });
      throw error;
    }

    await syncUser(user);
  }

  async function resendVerification(email: string, password: string) {
    let user = auth.currentUser;
    if (!user || user.email?.toLowerCase() !== email.toLowerCase()) {
      user = (await signInWithEmailAndPassword(auth, email, password)).user;
    }

    await reload(user);
    if (!needsEmailVerification(user)) {
      await syncUser(user);
      return true;
    }

    await sendVerificationEmail(user);
    return false;
  }

  async function refreshEmailVerification() {
    const user = auth.currentUser;
    if (!user) return false;

    await reload(user);
    if (needsEmailVerification(user)) return false;

    await getIdToken(user, true);
    await syncUser(user);
    return true;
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
    await syncUser(user);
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
    if (import.meta.env.VITE_GUEST_MODE !== 'true') {
      throw new Error('Guest mode is only available when VITE_GUEST_MODE is true.');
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
      await setDoc(doc(db, 'users', currentUser.uid), {
        schoolId,
        updatedAt: serverTimestamp(),
      }, { merge: true });
      setUserProfile(profile => profile ? { ...profile, schoolId } : profile);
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
    emailVerified,
    workspaceError,
    loading,
    signIn,
    signUp,
    resendVerification,
    refreshEmailVerification,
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
