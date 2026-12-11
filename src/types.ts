export interface PaymentRecord {
  id: string;
  month: string;
  amount: number;
  paidDate: string;
}

export interface MaintenanceRecord {
  id: string;
  title: string;
  cost: number;
  date: string;
  propertyName?: string; // لصيانة العقار ككل
}

export interface TenantUnit {
  id: string;
  propertyName: string;
  unitType: 'apartment' | 'shop'; // شقة أم محل
  unitNumber: string;
  floor: string;
  isOccupied: boolean;
  tenantName: string;
  nationalId: string;
  phone: string;
  contractStart: string;
  contractEnd: string;
  monthlyRent: number;
  depositAmount: number;
  dueDay: number;
  idCardImage?: string;
  contractImage?: string;
  payments: PaymentRecord[];
  maintenances: MaintenanceRecord[];
}
