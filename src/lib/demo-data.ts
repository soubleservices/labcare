import { Timestamp } from 'firebase/firestore';

function daysAgo(n: number): Timestamp {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return Timestamp.fromDate(d);
}

function daysFromNow(n: number): Timestamp {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return Timestamp.fromDate(d);
}

export const DEMO_SCHOOL_ID = 'demo-school-greenfield';
export const DEMO_LAB_ID = 'demo-lab-stem-01';

export const demoSchool = {
  id: DEMO_SCHOOL_ID,
  name: 'Greenfield Academy (DEMO)',
  email: 'lab@greenfieldacademy.edu',
  contactPerson: 'Dr. Priya Sharma',
  city: 'Bengaluru',
  state: 'Karnataka',
  country: 'India',
  timeZone: 'Asia/Kolkata',
  createdAt: daysAgo(90),
  updatedAt: daysAgo(1),
  createdBy: 'demo-user',
  isDemo: true,
};

export const demoLab = {
  id: DEMO_LAB_ID,
  schoolId: DEMO_SCHOOL_ID,
  name: 'STEM Innovation Lab',
  type: 'STEM Lab',
  department: 'Science & Technology',
  description: 'Primary STEM laboratory for robotics, electronics, and science experiments.',
  approximateItems: 200,
  createdAt: daysAgo(90),
  updatedAt: daysAgo(1),
  createdBy: 'demo-user',
};

export const demoInventory = [
  { id: 'inv-001', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, name: 'ESP32 Development Board', itemCode: 'ELEC-001', category: 'Electronics', brand: 'Espressif', quantity: 24, unit: 'pcs', storageLocation: 'Cabinet A, Shelf 2', condition: 'Good', status: 'Available', minimumThreshold: 5, notes: 'Wi-Fi + Bluetooth microcontroller', createdAt: daysAgo(60), updatedAt: daysAgo(5), createdBy: 'demo-user' },
  { id: 'inv-002', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, name: 'Arduino Nano', itemCode: 'ELEC-002', category: 'Electronics', brand: 'Arduino', quantity: 15, unit: 'pcs', storageLocation: 'Cabinet A, Shelf 2', condition: 'Good', status: 'Available', minimumThreshold: 5, notes: 'ATmega328P based board', createdAt: daysAgo(60), updatedAt: daysAgo(3), createdBy: 'demo-user' },
  { id: 'inv-003', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, name: 'HC-SR04 Ultrasonic Sensor', itemCode: 'ROBO-001', category: 'Robotics', brand: 'Generic', quantity: 30, unit: 'pcs', storageLocation: 'Cabinet B, Shelf 1', condition: 'Good', status: 'Available', minimumThreshold: 8, notes: 'Ultrasonic distance sensor 2cm-400cm', createdAt: daysAgo(55), updatedAt: daysAgo(2), createdBy: 'demo-user' },
  { id: 'inv-004', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, name: 'SG90 Servo Motor', itemCode: 'ROBO-002', category: 'Robotics', brand: 'Tower Pro', quantity: 18, unit: 'pcs', storageLocation: 'Cabinet B, Shelf 2', condition: 'Good', status: 'In Use', minimumThreshold: 5, notes: '9g micro servo motor', createdAt: daysAgo(55), updatedAt: daysAgo(1), createdBy: 'demo-user' },
  { id: 'inv-005', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, name: 'Digital Multimeter', itemCode: 'TOOL-001', category: 'Tools', brand: 'Fluke', quantity: 8, unit: 'pcs', storageLocation: 'Tool Cabinet, Shelf 1', condition: 'Good', status: 'Available', minimumThreshold: 3, notes: 'Auto-ranging digital multimeter', createdAt: daysAgo(50), updatedAt: daysAgo(7), createdBy: 'demo-user' },
  { id: 'inv-006', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, name: 'Breadboard (Full Size)', itemCode: 'ELEC-003', category: 'Electronics', brand: 'Generic', quantity: 20, unit: 'pcs', storageLocation: 'Cabinet A, Shelf 1', condition: 'Good', status: 'Available', minimumThreshold: 5, notes: '830-tie point solderless breadboard', createdAt: daysAgo(50), updatedAt: daysAgo(4), createdBy: 'demo-user' },
  { id: 'inv-007', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, name: 'Jumper Wire Kit', itemCode: 'ELEC-004', category: 'Electronics', brand: 'Generic', quantity: 3, unit: 'sets', storageLocation: 'Cabinet A, Drawer 1', condition: 'Good', status: 'Low Stock', minimumThreshold: 5, notes: 'M-M, M-F, F-F assorted lengths', createdAt: daysAgo(50), updatedAt: daysAgo(1), createdBy: 'demo-user' },
  { id: 'inv-008', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, name: 'Soldering Station', itemCode: 'TOOL-002', category: 'Tools', brand: 'Hakko', quantity: 4, unit: 'pcs', storageLocation: 'Tool Cabinet, Shelf 2', condition: 'Good', status: 'Available', minimumThreshold: 2, notes: 'Temperature-controlled soldering station 200-480°C', createdAt: daysAgo(45), updatedAt: daysAgo(10), createdBy: 'demo-user' },
  { id: 'inv-009', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, name: 'DHT11 Temperature Sensor', itemCode: 'ROBO-003', category: 'Robotics', brand: 'Generic', quantity: 14, unit: 'pcs', storageLocation: 'Cabinet B, Drawer 1', condition: 'Good', status: 'Available', minimumThreshold: 5, notes: 'Digital temperature and humidity sensor', createdAt: daysAgo(45), updatedAt: daysAgo(3), createdBy: 'demo-user' },
  { id: 'inv-010', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, name: 'Safety Goggles', itemCode: 'SAFE-001', category: 'Safety Equipment', brand: 'Uvex', quantity: 25, unit: 'pcs', storageLocation: 'Safety Cabinet', condition: 'Good', status: 'Available', minimumThreshold: 10, notes: 'Anti-fog lab safety goggles', createdAt: daysAgo(40), updatedAt: daysAgo(5), createdBy: 'demo-user' },
  { id: 'inv-011', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, name: 'Raspberry Pi 4B (4GB)', itemCode: 'ELEC-005', category: 'Electronics', brand: 'Raspberry Pi Foundation', quantity: 6, unit: 'pcs', storageLocation: 'Cabinet A, Shelf 3', condition: 'Good', status: 'In Use', minimumThreshold: 2, notes: 'Single-board computer with 4GB RAM', createdAt: daysAgo(40), updatedAt: daysAgo(2), createdBy: 'demo-user' },
  { id: 'inv-012', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, name: 'Oscilloscope (2-channel)', itemCode: 'TOOL-003', category: 'Tools', brand: 'Rigol', quantity: 2, unit: 'pcs', storageLocation: 'Tool Cabinet, Shelf 3', condition: 'Good', status: 'Under Maintenance', minimumThreshold: 1, notes: 'DS1054Z 50MHz oscilloscope', createdAt: daysAgo(35), updatedAt: daysAgo(1), createdBy: 'demo-user' },
];

export const demoMovements = [
  { id: 'mov-001', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, itemId: 'inv-004', itemName: 'SG90 Servo Motor', itemCode: 'ROBO-002', type: 'issue', quantity: 6, issuedTo: 'Mr. Rahul Verma', session: 'Robotics Workshop — Batch A', issueDate: daysAgo(5), expectedReturn: daysFromNow(2), status: 'active', notes: 'For arm assembly project', createdAt: daysAgo(5), updatedAt: daysAgo(5), createdBy: 'demo-user' },
  { id: 'mov-002', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, itemId: 'inv-011', itemName: 'Raspberry Pi 4B (4GB)', itemCode: 'ELEC-005', type: 'issue', quantity: 3, issuedTo: 'Ms. Anitha Kumar', session: 'AI & ML Project Week', issueDate: daysAgo(7), expectedReturn: daysFromNow(7), status: 'active', notes: 'For ML inference project', createdAt: daysAgo(7), updatedAt: daysAgo(7), createdBy: 'demo-user' },
  { id: 'mov-003', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, itemId: 'inv-001', itemName: 'ESP32 Development Board', itemCode: 'ELEC-001', type: 'issue', quantity: 5, issuedTo: 'Mr. Suresh Babu', session: 'IoT Foundations — Semester 1', issueDate: daysAgo(14), expectedReturn: daysAgo(3), returnDate: daysAgo(3), conditionAfterReturn: 'Good', missingQuantity: 0, status: 'returned', notes: 'All returned in good condition', createdAt: daysAgo(14), updatedAt: daysAgo(3), createdBy: 'demo-user' },
];

export const demoConsumables = [
  { id: 'con-001', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, name: 'Solder Wire (60/40)', category: 'Materials', quantity: 2, unit: 'rolls', minimumThreshold: 3, storageLocation: 'Tool Cabinet, Drawer 1', status: 'Low Stock', notes: '0.8mm flux-core solder wire', createdAt: daysAgo(60), updatedAt: daysAgo(3), createdBy: 'demo-user' },
  { id: 'con-002', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, name: 'Lab Gloves (M)', category: 'Safety', quantity: 45, unit: 'pairs', minimumThreshold: 20, storageLocation: 'Safety Cabinet', status: 'Available', notes: 'Nitrile examination gloves, medium', createdAt: daysAgo(60), updatedAt: daysAgo(5), createdBy: 'demo-user' },
  { id: 'con-003', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, name: 'Isopropyl Alcohol 99%', category: 'Cleaning', quantity: 0, unit: 'bottles', minimumThreshold: 2, storageLocation: 'Chemical Cabinet', status: 'Out of Stock', notes: 'For PCB and component cleaning', createdAt: daysAgo(45), updatedAt: daysAgo(2), createdBy: 'demo-user' },
  { id: 'con-004', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, name: 'Resistor Pack (Assorted)', category: 'Electronics', quantity: 8, unit: 'packs', minimumThreshold: 3, storageLocation: 'Cabinet A, Drawer 2', status: 'Available', notes: 'E12 series 1/4W carbon film resistors', createdAt: daysAgo(45), updatedAt: daysAgo(1), createdBy: 'demo-user' },
  { id: 'con-005', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, name: 'Double-Sided PCB', category: 'Electronics', quantity: 12, unit: 'pcs', minimumThreshold: 10, storageLocation: 'Cabinet B, Drawer 2', status: 'Available', notes: '10x10cm FR4 double-sided copper board', createdAt: daysAgo(30), updatedAt: daysAgo(7), createdBy: 'demo-user' },
];

export const demoMaintenance = [
  { id: 'mnt-001', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, itemId: 'inv-012', itemName: 'Oscilloscope (2-channel)', type: 'Repair', description: 'Channel 2 probe calibration failure. Needs firmware update and probe replacement.', assignedTo: 'Mr. Dinesh Raju', scheduledDate: daysAgo(3), dueDate: daysFromNow(4), status: 'In Progress', cost: 1500, notes: 'Spare probe ordered from supplier', createdAt: daysAgo(5), updatedAt: daysAgo(1), createdBy: 'demo-user' },
  { id: 'mnt-002', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, itemId: 'inv-008', itemName: 'Soldering Station', type: 'Routine Inspection', description: 'Annual safety inspection and tip replacement for all 4 stations.', assignedTo: 'Mr. Dinesh Raju', scheduledDate: daysFromNow(7), dueDate: daysFromNow(10), status: 'Scheduled', createdAt: daysAgo(2), updatedAt: daysAgo(2), createdBy: 'demo-user' },
  { id: 'mnt-003', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, itemId: 'inv-005', itemName: 'Digital Multimeter', type: 'Calibration', description: 'Periodic calibration check for accuracy verification.', assignedTo: 'Ms. Priya Sharma', scheduledDate: daysAgo(30), dueDate: daysAgo(25), status: 'Completed', cost: 800, notes: 'All 8 units passed calibration check', createdAt: daysAgo(35), updatedAt: daysAgo(25), createdBy: 'demo-user' },
];

export const demoAuditLogs = [
  { id: 'aud-001', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, action: 'ITEM_ADDED', entity: 'inventory', entityId: 'inv-001', description: 'Added 24x ESP32 Development Board to inventory', actorId: 'demo-user', actorName: 'Dr. Priya Sharma', createdAt: daysAgo(60) },
  { id: 'aud-002', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, action: 'ITEM_ISSUED', entity: 'movement', entityId: 'mov-001', description: 'Issued 6x SG90 Servo Motor to Mr. Rahul Verma', actorId: 'demo-user', actorName: 'Dr. Priya Sharma', createdAt: daysAgo(5) },
  { id: 'aud-003', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, action: 'ITEM_RETURNED', entity: 'movement', entityId: 'mov-003', description: 'Returned 5x ESP32 Development Board from Mr. Suresh Babu', actorId: 'demo-user', actorName: 'Dr. Priya Sharma', createdAt: daysAgo(3) },
  { id: 'aud-004', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, action: 'MAINTENANCE_CREATED', entity: 'maintenance', entityId: 'mnt-001', description: 'Created maintenance record for Oscilloscope', actorId: 'demo-user', actorName: 'Dr. Priya Sharma', createdAt: daysAgo(5) },
  { id: 'aud-005', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, action: 'CONSUMABLE_USED', entity: 'consumable', entityId: 'con-001', description: 'Recorded usage of 1x Solder Wire (60/40)', actorId: 'demo-user', actorName: 'Mr. Rahul Verma', createdAt: daysAgo(3) },
  { id: 'aud-006', schoolId: DEMO_SCHOOL_ID, labId: DEMO_LAB_ID, action: 'ITEM_ADDED', entity: 'inventory', entityId: 'inv-012', description: 'Added 2x Oscilloscope (2-channel) to inventory', actorId: 'demo-user', actorName: 'Dr. Priya Sharma', createdAt: daysAgo(35) },
];

export const demoMembers = [
  { id: 'demo-user', schoolId: DEMO_SCHOOL_ID, userId: 'demo-user', name: 'Dr. Priya Sharma', email: 'priya@greenfieldacademy.edu', role: 'administrator', status: 'active', joinedAt: daysAgo(90), createdAt: daysAgo(90), updatedAt: daysAgo(90) },
  { id: 'member-002', schoolId: DEMO_SCHOOL_ID, userId: 'member-002', name: 'Mr. Rahul Verma', email: 'rahul@greenfieldacademy.edu', role: 'lab_manager', status: 'active', joinedAt: daysAgo(60), createdAt: daysAgo(60), updatedAt: daysAgo(60) },
  { id: 'member-003', schoolId: DEMO_SCHOOL_ID, userId: 'member-003', name: 'Ms. Anitha Kumar', email: 'anitha@greenfieldacademy.edu', role: 'staff', status: 'active', joinedAt: daysAgo(45), createdAt: daysAgo(45), updatedAt: daysAgo(45) },
  { id: 'member-004', schoolId: DEMO_SCHOOL_ID, userId: 'member-004', name: 'Mr. Dinesh Raju', email: 'dinesh@greenfieldacademy.edu', role: 'staff', status: 'active', joinedAt: daysAgo(30), createdAt: daysAgo(30), updatedAt: daysAgo(30) },
  { id: 'member-005', schoolId: DEMO_SCHOOL_ID, userId: 'member-005', name: 'Ms. Kavya Reddy', email: 'kavya@greenfieldacademy.edu', role: 'viewer', status: 'invited', joinedAt: daysAgo(5), createdAt: daysAgo(5), updatedAt: daysAgo(5) },
];
