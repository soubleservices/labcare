import { Timestamp } from 'firebase/firestore';

export type UserRole = 'administrator' | 'lab_manager' | 'staff' | 'viewer';

export interface School {
  id: string;
  name: string;
  email: string;
  contactPerson: string;
  city: string;
  state: string;
  country: string;
  logoUrl?: string;
  address?: string;
  timeZone?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
  isDemo?: boolean;
}

export interface Lab {
  id: string;
  schoolId: string;
  name: string;
  type: 'STEM Lab' | 'Robotics Lab' | 'Science Lab' | 'Electronics Lab' | 'Computer Lab' | 'Makerspace' | 'Other';
  department?: string;
  description?: string;
  approximateItems?: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
}

export interface Member {
  id: string;
  schoolId: string;
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  status: 'active' | 'invited' | 'removed';
  joinedAt: Timestamp;
  invitedBy?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type ItemCategory = 'Electronics' | 'Robotics' | 'Tools' | 'Science Equipment' | 'Computers' | 'Safety Equipment' | 'Consumables' | 'Other';
export type ItemCondition = 'New' | 'Good' | 'Fair' | 'Needs Repair' | 'Unusable';
export type ItemStatus = 'Available' | 'In Use' | 'Low Stock' | 'Under Maintenance' | 'Retired';

export interface InventoryItem {
  id: string;
  schoolId: string;
  labId: string;
  name: string;
  itemCode: string;
  category: ItemCategory;
  brand?: string;
  quantity: number;
  unit: string;
  storageLocation: string;
  condition: ItemCondition;
  status: ItemStatus;
  minimumThreshold: number;
  notes?: string;
  imageUrl?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
}

export type MovementType = 'issue' | 'return';

export interface Movement {
  id: string;
  schoolId: string;
  labId: string;
  itemId: string;
  itemName: string;
  itemCode: string;
  type: MovementType;
  quantity: number;
  issuedTo: string;
  session: string;
  issueDate: Timestamp;
  expectedReturn?: Timestamp;
  returnDate?: Timestamp;
  conditionAfterReturn?: ItemCondition;
  missingQuantity?: number;
  damagedQuantity?: number;
  notes?: string;
  status: 'active' | 'returned' | 'overdue';
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
}

export interface Consumable {
  id: string;
  schoolId: string;
  labId: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  minimumThreshold: number;
  storageLocation: string;
  status: 'Available' | 'Low Stock' | 'Out of Stock';
  notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
}

export interface ConsumableUsage {
  id: string;
  schoolId: string;
  consumableId: string;
  consumableName: string;
  quantityConsumed: number;
  session: string;
  date: Timestamp;
  notes?: string;
  createdAt: Timestamp;
  createdBy: string;
}

export interface ConsumableRestock {
  id: string;
  schoolId: string;
  consumableId: string;
  consumableName: string;
  quantityAdded: number;
  date: Timestamp;
  supplierRef?: string;
  notes?: string;
  createdAt: Timestamp;
  createdBy: string;
}

export type MaintenanceType = 'Routine Inspection' | 'Repair' | 'Calibration' | 'Cleaning' | 'Replacement' | 'Other';
export type MaintenanceStatus = 'Scheduled' | 'In Progress' | 'Completed' | 'Overdue';

export interface MaintenanceRecord {
  id: string;
  schoolId: string;
  labId: string;
  itemId: string;
  itemName: string;
  type: MaintenanceType;
  description: string;
  assignedTo: string;
  scheduledDate: Timestamp;
  dueDate: Timestamp;
  completedDate?: Timestamp;
  status: MaintenanceStatus;
  cost?: number;
  notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
}

export interface AuditLog {
  id: string;
  schoolId: string;
  labId?: string;
  action: string;
  entity: string;
  entityId: string;
  description: string;
  actorId: string;
  actorName: string;
  metadata?: Record<string, unknown>;
  createdAt: Timestamp;
}

export interface StorageLocation {
  id: string;
  schoolId: string;
  name: string;
  type: 'Cabinet' | 'Shelf' | 'Drawer' | 'Room' | 'Storage Box' | 'Other';
  description?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Notification {
  id: string;
  schoolId: string;
  userId: string;
  type: 'low_stock' | 'maintenance_due' | 'overdue_return' | 'general';
  title: string;
  message: string;
  read: boolean;
  link?: string;
  createdAt: Timestamp;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  schoolId?: string;
  photoURL?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface OnboardingData {
  schoolName: string;
  schoolEmail: string;
  contactPerson: string;
  city: string;
  state: string;
  country: string;
  labName: string;
  labType: Lab['type'];
  department: string;
  approximateItems: number;
}
