export type MaterialType = 'PLA' | 'PETG' | 'ABS' | 'TPU' | 'Resin' | 'Carbon Fiber Nylon';

export type CategoryType = string;

export interface CategorySection {
  id: string;
  name: string;
  sortOrder: number;
}

export interface Product {
  id: string;
  productNumber: number; // permanent unique number formatted via formatProductId (e.g. PD 001)
  name: string;
  category: CategoryType;
  description: string;
  material: MaterialType;
  layerHeight: string; // e.g. "0.2mm"
  infill: string; // e.g. "20% Gyroid"
  printTime: string; // e.g. "14 hrs 30 min"
  dimensions: string; // e.g. "120 x 85 x 95 mm"
  weight: string; // e.g. "145g"
  nozzleTemp: string; // e.g. "215°C"
  bedTemp: string; // e.g. "60°C"
  supportNeeded: boolean;
  postProcessing: string; // e.g. "Sanded and primed"
  imageUrl: string;
  secondaryImages?: string[];
  featured: boolean;
  tags: string[];
  price: number; // in INR (e.g. 125000 for ₹1,25,000)
  createdAt: number;
}

export interface DraftOrderItem {
  productId: string;
  productName: string;
  price: number;
  imageUrl: string;
  category: string;
  quantity: number;
}

export type OrderStatus = 'PENDING' | 'DONE';

export interface OrderNoteItem {
  id: string;
  productId: string | null;
  productNameSnapshot: string;
  priceSnapshot: number;
  quantity: number;
}

export interface OrderNote {
  id: string;
  customerName: string;
  phone?: string;
  note: string;
  status: OrderStatus;
  items: OrderNoteItem[];
  createdAt: number;
}

export interface BusinessProfile {
  name: string;
  logoUrl: string | null;
  phone: string;
  address: string;
}

