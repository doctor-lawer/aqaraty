export interface PaymentRecord {
  id: string;
  month: string;
  amount: number;
  paidDate: string;
}

export interface UtilityBillRecord {
  id: string;
  type: 'gas' | 'electricity' | 'water';
  month: string;
  amount: number;
  paidDate: string;
}

export interface MaintenanceRecord {
  id: string;
  title: string;
  cost: number;
  date: string;
  propertyName?: string;
}

export interface TenantUnit {
  id: string;
  propertyName: string;
  unitType: 'apartment' | 'shop';
  unitNumber: string;
  floor: string;
  isOccupied: boolean;
  tenantName: string;
  nationalId: string;
  phone: string;
  phones?: string[];
  contractStart: string;
  contractEnd: string;
  monthlyRent: number;
  depositAmount: number;
  dueDay: number;
  idCardImage?: string;
  idCardName?: string;
  idCardType?: string;
  contractImage?: string;
  contractName?: string;
  contractType?: string;
  payments: PaymentRecord[];
  utilities?: UtilityBillRecord[];
  maintenances: MaintenanceRecord[];
}
