// Firestore write operations — all data mutations go through here.

import {
  doc, updateDoc, addDoc,
  collection, serverTimestamp, runTransaction,
} from 'firebase/firestore';
import { db } from './firebase';
import type {
  InventoryItem, Movement, Consumable, MaintenanceRecord,
  AuditLog,
} from '../types';

// ─── Audit log helper ────────────────────────────────────────────────────────

export async function addAuditLog(
  schoolId: string,
  entry: Omit<AuditLog, 'id' | 'createdAt'>,
) {
  await addDoc(collection(db, 'schools', schoolId, 'auditLogs'), {
    ...entry,
    createdBy: entry.actorId,
    createdAt: serverTimestamp(),
  });
}

// ─── Inventory ───────────────────────────────────────────────────────────────

export async function addInventoryItem(
  schoolId: string,
  item: Omit<InventoryItem, 'id' | 'createdAt' | 'updatedAt'>,
  actorId: string,
  actorName: string,
) {
  const ref = await addDoc(collection(db, 'schools', schoolId, 'inventory'), {
    ...item,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await addAuditLog(schoolId, {
    schoolId,
    labId: item.labId,
    action: 'ITEM_ADDED',
    entity: 'inventory',
    entityId: ref.id,
    description: `Added ${item.quantity}× ${item.name}`,
    actorId,
    actorName,
  });
  return ref.id;
}

export async function updateInventoryItem(
  schoolId: string,
  itemId: string,
  updates: Partial<InventoryItem>,
  actorId: string,
  actorName: string,
) {
  await updateDoc(doc(db, 'schools', schoolId, 'inventory', itemId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
  await addAuditLog(schoolId, {
    schoolId,
    action: 'ITEM_UPDATED',
    entity: 'inventory',
    entityId: itemId,
    description: `Updated inventory item`,
    actorId,
    actorName,
  });
}

export async function retireInventoryItem(
  schoolId: string,
  itemId: string,
  actorId: string,
  actorName: string,
) {
  await updateDoc(doc(db, 'schools', schoolId, 'inventory', itemId), {
    status: 'Retired',
    updatedAt: serverTimestamp(),
  });
  await addAuditLog(schoolId, {
    schoolId,
    action: 'ITEM_RETIRED',
    entity: 'inventory',
    entityId: itemId,
    description: `Retired inventory item`,
    actorId,
    actorName,
  });
}

// ─── Movements ───────────────────────────────────────────────────────────────

export async function issueEquipment(
  schoolId: string,
  movement: Omit<Movement, 'id' | 'createdAt' | 'updatedAt' | 'type' | 'status'>,
  actorId: string,
  actorName: string,
) {
  const { itemId, quantity, itemName } = movement;
  if (!Number.isInteger(quantity) || quantity <= 0) throw new Error('Issue quantity must be a positive whole number');

  await runTransaction(db, async (tx) => {
    const itemRef = doc(db, 'schools', schoolId, 'inventory', itemId);
    const itemSnap = await tx.get(itemRef);
    if (!itemSnap.exists()) throw new Error('Item not found');

    const currentQty: number = itemSnap.data().quantity ?? 0;
    if (currentQty < quantity) throw new Error(`Only ${currentQty} units available`);

    const newQty = currentQty - quantity;
    const minThreshold: number = itemSnap.data().minimumThreshold ?? 0;
    tx.update(itemRef, {
      quantity: newQty,
      status: newQty <= minThreshold ? 'Low Stock' : 'Available',
      updatedAt: serverTimestamp(),
    });

    const movRef = doc(collection(db, 'schools', schoolId, 'movements'));
    tx.set(movRef, {
      ...movement,
      type: 'issue',
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  await addAuditLog(schoolId, {
    schoolId,
    action: 'ITEM_ISSUED',
    entity: 'movement',
    entityId: itemId,
    description: `Issued ${quantity}× ${itemName} to ${movement.issuedTo}`,
    actorId,
    actorName,
  });
}

export async function returnEquipment(
  schoolId: string,
  movementId: string,
  itemId: string,
  returnData: {
    quantityReturned: number;
    conditionAfterReturn: string;
    missingQuantity: number;
    damagedQuantity: number;
    notes: string;
    itemName: string;
  },
  actorId: string,
  actorName: string,
) {
  if (
    !Number.isInteger(returnData.quantityReturned) || returnData.quantityReturned < 0 ||
    !Number.isInteger(returnData.missingQuantity) || returnData.missingQuantity < 0 ||
    !Number.isInteger(returnData.damagedQuantity) || returnData.damagedQuantity < 0
  ) throw new Error('Returned, missing, and damaged quantities must be non-negative whole numbers');

  await runTransaction(db, async (tx) => {
    const movementRef = doc(db, 'schools', schoolId, 'movements', movementId);
    const movementSnap = await tx.get(movementRef);
    if (!movementSnap.exists()) throw new Error('Movement not found');
    const movementData = movementSnap.data();
    if (movementData.status !== 'active' && movementData.status !== 'overdue') throw new Error('This issue has already been closed');
    if (returnData.quantityReturned + returnData.missingQuantity + returnData.damagedQuantity !== movementData.quantity) {
      throw new Error('Returned, missing, and damaged quantities must account for the full issued quantity');
    }

    const itemRef = doc(db, 'schools', schoolId, 'inventory', itemId);
    const itemSnap = await tx.get(itemRef);
    if (!itemSnap.exists()) throw new Error('Item not found');

    const currentQty: number = itemSnap.data().quantity ?? 0;
    const minThreshold: number = itemSnap.data().minimumThreshold ?? 0;
    const newQty = currentQty + returnData.quantityReturned;
    const newStatus = newQty <= minThreshold ? 'Low Stock' : 'Available';

    tx.update(itemRef, {
      quantity: newQty,
      status: newStatus,
      updatedAt: serverTimestamp(),
    });

    tx.update(movementRef, {
      status: 'returned',
      returnDate: serverTimestamp(),
      conditionAfterReturn: returnData.conditionAfterReturn,
      missingQuantity: returnData.missingQuantity,
      damagedQuantity: returnData.damagedQuantity,
      notes: returnData.notes,
      updatedAt: serverTimestamp(),
    });
  });

  await addAuditLog(schoolId, {
    schoolId,
    action: 'ITEM_RETURNED',
    entity: 'movement',
    entityId: movementId,
    description: `Returned ${returnData.quantityReturned}× ${returnData.itemName}`,
    actorId,
    actorName,
  });
}

// ─── Consumables ─────────────────────────────────────────────────────────────

export async function addConsumable(
  schoolId: string,
  consumable: Omit<Consumable, 'id' | 'createdAt' | 'updatedAt'>,
  actorId: string,
  actorName: string,
) {
  const ref = await addDoc(collection(db, 'schools', schoolId, 'consumables'), {
    ...consumable,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await addAuditLog(schoolId, {
    schoolId,
    action: 'CONSUMABLE_ADDED',
    entity: 'consumable',
    entityId: ref.id,
    description: `Added consumable ${consumable.name}`,
    actorId,
    actorName,
  });
  return ref.id;
}

export async function recordConsumableUsage(
  schoolId: string,
  consumableId: string,
  consumableName: string,
  quantityConsumed: number,
  session: string,
  notes: string,
  actorId: string,
  actorName: string,
) {
  if (!Number.isInteger(quantityConsumed) || quantityConsumed <= 0) {
    throw new Error('Usage quantity must be a positive whole number');
  }

  await runTransaction(db, async (tx) => {
    const ref = doc(db, 'schools', schoolId, 'consumables', consumableId);
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error('Consumable not found');

    const current: number = snap.data().quantity ?? 0;
    if (current < quantityConsumed) throw new Error(`Only ${current} units available`);

    const newQty = current - quantityConsumed;
    const minThreshold: number = snap.data().minimumThreshold ?? 0;
    const newStatus = newQty === 0 ? 'Out of Stock' : newQty <= minThreshold ? 'Low Stock' : 'Available';

    tx.update(ref, { quantity: newQty, status: newStatus, updatedAt: serverTimestamp() });

    const usageRef = doc(collection(db, 'schools', schoolId, 'consumableUsage'));
    tx.set(usageRef, {
      schoolId,
      consumableId,
      consumableName,
      quantityConsumed,
      session,
      notes,
      date: serverTimestamp(),
      createdAt: serverTimestamp(),
      createdBy: actorId,
    });
  });

  await addAuditLog(schoolId, {
    schoolId,
    action: 'CONSUMABLE_USED',
    entity: 'consumable',
    entityId: consumableId,
    description: `Used ${quantityConsumed}× ${consumableName}`,
    actorId,
    actorName,
  });
}

export async function restockConsumable(
  schoolId: string,
  consumableId: string,
  consumableName: string,
  quantityAdded: number,
  supplierRef: string,
  notes: string,
  actorId: string,
  actorName: string,
) {
  if (!Number.isInteger(quantityAdded) || quantityAdded <= 0) {
    throw new Error('Restock quantity must be a positive whole number');
  }

  await runTransaction(db, async (tx) => {
    const ref = doc(db, 'schools', schoolId, 'consumables', consumableId);
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error('Consumable not found');

    const current: number = snap.data().quantity ?? 0;
    const newQty = current + quantityAdded;
    const minThreshold: number = snap.data().minimumThreshold ?? 0;
    const newStatus = newQty === 0 ? 'Out of Stock' : newQty <= minThreshold ? 'Low Stock' : 'Available';

    tx.update(ref, { quantity: newQty, status: newStatus, updatedAt: serverTimestamp() });

    const restockRef = doc(collection(db, 'schools', schoolId, 'consumableRestocks'));
    tx.set(restockRef, {
      schoolId,
      consumableId,
      consumableName,
      quantityAdded,
      supplierRef,
      notes,
      date: serverTimestamp(),
      createdAt: serverTimestamp(),
      createdBy: actorId,
    });
  });

  await addAuditLog(schoolId, {
    schoolId,
    action: 'CONSUMABLE_RESTOCKED',
    entity: 'consumable',
    entityId: consumableId,
    description: `Restocked ${quantityAdded}× ${consumableName}`,
    actorId,
    actorName,
  });
}

// ─── Maintenance ─────────────────────────────────────────────────────────────

export async function addMaintenanceRecord(
  schoolId: string,
  record: Omit<MaintenanceRecord, 'id' | 'createdAt' | 'updatedAt'>,
  actorId: string,
  actorName: string,
) {
  const ref = await addDoc(collection(db, 'schools', schoolId, 'maintenance'), {
    ...record,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Mark item as Under Maintenance
  await updateDoc(doc(db, 'schools', schoolId, 'inventory', record.itemId), {
    status: 'Under Maintenance',
    updatedAt: serverTimestamp(),
  });

  await addAuditLog(schoolId, {
    schoolId,
    action: 'MAINTENANCE_CREATED',
    entity: 'maintenance',
    entityId: ref.id,
    description: `Created ${record.type} record for ${record.itemName}`,
    actorId,
    actorName,
  });
  return ref.id;
}

export async function updateMaintenanceRecord(
  schoolId: string,
  recordId: string,
  updates: Partial<MaintenanceRecord>,
  itemId: string,
  actorId: string,
  actorName: string,
) {
  await updateDoc(doc(db, 'schools', schoolId, 'maintenance', recordId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });

  // If completed, restore item to Available
  if (updates.status === 'Completed') {
    await updateDoc(doc(db, 'schools', schoolId, 'inventory', itemId), {
      status: 'Available',
      updatedAt: serverTimestamp(),
    });
  }

  await addAuditLog(schoolId, {
    schoolId,
    action: 'MAINTENANCE_UPDATED',
    entity: 'maintenance',
    entityId: recordId,
    description: `Updated maintenance record — status: ${updates.status ?? 'updated'}`,
    actorId,
    actorName,
  });
}

// ─── Team ────────────────────────────────────────────────────────────────────

export async function updateMemberRole(
  schoolId: string,
  memberId: string,
  newRole: string,
  actorId: string,
  actorName: string,
) {
  await updateDoc(doc(db, 'schools', schoolId, 'members', memberId), {
    role: newRole,
    updatedAt: serverTimestamp(),
  });
  await addAuditLog(schoolId, {
    schoolId,
    action: 'MEMBER_ROLE_CHANGED',
    entity: 'member',
    entityId: memberId,
    description: `Changed member role to ${newRole}`,
    actorId,
    actorName,
  });
}

export async function removeMember(
  schoolId: string,
  memberId: string,
  actorId: string,
  actorName: string,
) {
  await updateDoc(doc(db, 'schools', schoolId, 'members', memberId), {
    status: 'removed',
    updatedAt: serverTimestamp(),
  });
  await addAuditLog(schoolId, {
    schoolId,
    action: 'MEMBER_REMOVED',
    entity: 'member',
    entityId: memberId,
    description: `Removed team member`,
    actorId,
    actorName,
  });
}
