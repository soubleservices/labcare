// Custom hooks for data fetching — uses demo data when schoolId is demo,
// otherwise queries Firestore.

import { useState, useEffect } from 'react';
import {
  collection, query, orderBy, onSnapshot,
  doc, getDoc, getDocs,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  demoInventory, demoMovements, demoConsumables,
  demoMaintenance, demoAuditLogs, demoMembers,
  demoSchool, demoLab, DEMO_SCHOOL_ID,
} from './demo-data';
import type {
  InventoryItem, Movement, Consumable, MaintenanceRecord,
  AuditLog, Member, School, Lab,
} from '../types';

export function useIsDemo(schoolId: string | null) {
  return schoolId === DEMO_SCHOOL_ID;
}

// ─── Inventory ──────────────────────────────────────────────────────────────

export function useInventory(schoolId: string | null) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const isDemo = useIsDemo(schoolId);

  useEffect(() => {
    if (!schoolId) { setLoading(false); return; }

    if (isDemo) {
      setItems(demoInventory as unknown as InventoryItem[]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'schools', schoolId, 'inventory'),
      orderBy('createdAt', 'desc'),
    );
    const unsub = onSnapshot(q, snap => {
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() } as InventoryItem)));
      setLoading(false);
    }, () => setLoading(false));
    return unsub;
  }, [schoolId, isDemo]);

  return { items, loading };
}

export function useInventoryItem(schoolId: string | null, itemId: string | undefined) {
  const [item, setItem] = useState<InventoryItem | null>(null);
  const [loading, setLoading] = useState(true);
  const isDemo = useIsDemo(schoolId);

  useEffect(() => {
    if (!schoolId || !itemId) { setLoading(false); return; }

    if (isDemo) {
      const found = demoInventory.find(i => i.id === itemId);
      setItem(found as unknown as InventoryItem || null);
      setLoading(false);
      return;
    }

    getDoc(doc(db, 'schools', schoolId, 'inventory', itemId))
      .then(d => { setItem(d.exists() ? { id: d.id, ...d.data() } as InventoryItem : null); setLoading(false); })
      .catch(() => setLoading(false));
  }, [schoolId, itemId, isDemo]);

  return { item, loading };
}

// ─── Movements ──────────────────────────────────────────────────────────────

export function useMovements(schoolId: string | null) {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const isDemo = useIsDemo(schoolId);

  useEffect(() => {
    if (!schoolId) { setLoading(false); return; }

    if (isDemo) {
      setMovements(demoMovements as unknown as Movement[]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'schools', schoolId, 'movements'),
      orderBy('createdAt', 'desc'),
    );
    const unsub = onSnapshot(q, snap => {
      setMovements(snap.docs.map(d => ({ id: d.id, ...d.data() } as Movement)));
      setLoading(false);
    }, () => setLoading(false));
    return unsub;
  }, [schoolId, isDemo]);

  return { movements, loading };
}

// ─── Consumables ────────────────────────────────────────────────────────────

export function useConsumables(schoolId: string | null) {
  const [consumables, setConsumables] = useState<Consumable[]>([]);
  const [loading, setLoading] = useState(true);
  const isDemo = useIsDemo(schoolId);

  useEffect(() => {
    if (!schoolId) { setLoading(false); return; }

    if (isDemo) {
      setConsumables(demoConsumables as unknown as Consumable[]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'schools', schoolId, 'consumables'),
      orderBy('createdAt', 'desc'),
    );
    const unsub = onSnapshot(q, snap => {
      setConsumables(snap.docs.map(d => ({ id: d.id, ...d.data() } as Consumable)));
      setLoading(false);
    }, () => setLoading(false));
    return unsub;
  }, [schoolId, isDemo]);

  return { consumables, loading };
}

// ─── Maintenance ────────────────────────────────────────────────────────────

export function useMaintenance(schoolId: string | null) {
  const [records, setRecords] = useState<MaintenanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const isDemo = useIsDemo(schoolId);

  useEffect(() => {
    if (!schoolId) { setLoading(false); return; }

    if (isDemo) {
      setRecords(demoMaintenance as unknown as MaintenanceRecord[]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'schools', schoolId, 'maintenance'),
      orderBy('createdAt', 'desc'),
    );
    const unsub = onSnapshot(q, snap => {
      setRecords(snap.docs.map(d => ({ id: d.id, ...d.data() } as MaintenanceRecord)));
      setLoading(false);
    }, () => setLoading(false));
    return unsub;
  }, [schoolId, isDemo]);

  return { records, loading };
}

// ─── Audit Logs ─────────────────────────────────────────────────────────────

export function useAuditLogs(schoolId: string | null, limitCount = 20) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const isDemo = useIsDemo(schoolId);

  useEffect(() => {
    if (!schoolId) { setLoading(false); return; }

    if (isDemo) {
      setLogs(demoAuditLogs.slice(0, limitCount) as unknown as AuditLog[]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'schools', schoolId, 'auditLogs'),
      orderBy('createdAt', 'desc'),
    );
    const unsub = onSnapshot(q, snap => {
      setLogs(snap.docs.slice(0, limitCount).map(d => ({ id: d.id, ...d.data() } as AuditLog)));
      setLoading(false);
    }, () => setLoading(false));
    return unsub;
  }, [schoolId, isDemo, limitCount]);

  return { logs, loading };
}

// ─── Members ────────────────────────────────────────────────────────────────

export function useMembers(schoolId: string | null) {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const isDemo = useIsDemo(schoolId);

  useEffect(() => {
    if (!schoolId) { setLoading(false); return; }

    if (isDemo) {
      setMembers(demoMembers as unknown as Member[]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'schools', schoolId, 'members'),
      orderBy('createdAt', 'asc'),
    );
    const unsub = onSnapshot(q, snap => {
      setMembers(snap.docs.map(d => ({ id: d.id, ...d.data() } as Member)));
      setLoading(false);
    }, () => setLoading(false));
    return unsub;
  }, [schoolId, isDemo]);

  return { members, loading };
}

// ─── School ──────────────────────────────────────────────────────────────────

export function useSchool(schoolId: string | null) {
  const [school, setSchool] = useState<School | null>(null);
  const [loading, setLoading] = useState(true);
  const isDemo = useIsDemo(schoolId);

  useEffect(() => {
    if (!schoolId) { setLoading(false); return; }

    if (isDemo) {
      setSchool(demoSchool as unknown as School);
      setLoading(false);
      return;
    }

    getDoc(doc(db, 'schools', schoolId))
      .then(d => { setSchool(d.exists() ? { id: d.id, ...d.data() } as School : null); setLoading(false); })
      .catch(() => setLoading(false));
  }, [schoolId, isDemo]);

  return { school, loading };
}

// ─── Lab ─────────────────────────────────────────────────────────────────────

export function useLabs(schoolId: string | null) {
  const [labs, setLabs] = useState<Lab[]>([]);
  const [loading, setLoading] = useState(true);
  const isDemo = useIsDemo(schoolId);

  useEffect(() => {
    if (!schoolId) { setLoading(false); return; }

    if (isDemo) {
      setLabs([demoLab as unknown as Lab]);
      setLoading(false);
      return;
    }

    getDocs(collection(db, 'schools', schoolId, 'labs'))
      .then(snap => { setLabs(snap.docs.map(d => ({ id: d.id, ...d.data() } as Lab))); setLoading(false); })
      .catch(() => setLoading(false));
  }, [schoolId, isDemo]);

  return { labs, loading };
}
