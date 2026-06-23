import { db, isMockFirebase } from './firebase';
import { 
  collection, 
  getDocs, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc,
  query,
  orderBy,
  limit
} from 'firebase/firestore';

export interface ProductVariant {
  label: string;
  price: number;
  unit: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  variants: ProductVariant[];
  storage: string;
  shelfLife: string;
  available: boolean;
  description: string;
  images: string[];   // Firebase Storage URLs or /assets/ paths
}

export interface OrderItem {
  productName: string;
  variantLabel: string;
  quantity: number;
  price: number;
  unit?: string;
  isAddon?: boolean;
}

export interface Order {
  id: string;
  customerName: string;
  phoneNumber: string;
  socialUrl: string;      // NOT facebookLink
  email: string | null;
  address: string;
  payment: string;
  deliveryDate: string;
  deliveryTime: string | null;
  items: OrderItem[];
  total: number;
  specialInstructions: string | null;
  status: 'pending' | 'confirmed' | 'cancelled';
  createdAt: number;
}

export interface Addon {
  id: string;
  name: string;
  price: number;
  image: string;   // Firebase Storage URL — NOT imageUrl
  isAddon: true;
  available?: boolean;
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  inquiryType: 'Concern' | 'Special Order Request' | 'Feedback' | 'Other';
  message: string;
  createdAt: number;
}

const SEED_PRODUCTS: Product[] = [
  {
    id: 'burnt-basque',
    name: 'Burnt Basque Cheesecake',
    category: 'cakes',
    description: 'Classic burnt Basque cheesecake.',
    images: [],
    variants: [
      { label: 'Regular 6in', price: 690, unit: 'cake' },
      { label: 'Large 6in', price: 1350, unit: 'cake' }
    ],
    storage: 'Refrigerated',
    shelfLife: '4-5 days',
    available: true
  },

  {
    id: 'burnt-basque-blueberries',
    name: 'Burnt Basque w/ Blueberries',
    category: 'cakes',
    description: 'Burnt Basque cheesecake topped with blueberries.',
    images: [],
    variants: [
      { label: 'Regular 6in', price: 790, unit: 'cake' },
      { label: 'Large 6in', price: 1500, unit: 'cake' }
    ],
    storage: 'Refrigerated',
    shelfLife: '3-4 days',
    available: true
  },

  {
    id: 'chocolate-cake',
    name: 'Chocolate Cake',
    category: 'cakes',
    description: 'Rich and moist chocolate cake.',
    images: [],
    variants: [
      { label: 'Regular 8x8', price: 650, unit: 'cake' }
    ],
    storage: 'Refrigerated',
    shelfLife: '4-5 days',
    available: true
  },

  {
    id: 'cookies',
    name: 'Cookies',
    category: 'cookies',
    description: 'Freshly baked cookies.',
    images: [],
    variants: [
      { label: 'Regular 25g - 5pcs', price: 130, unit: 'box' },
      { label: 'Regular 25g - 10pcs', price: 250, unit: 'box' },
      { label: 'Regular 25g - 20pcs', price: 480, unit: 'box' },
      { label: 'Large 50g - 5pcs', price: 270, unit: 'box' },
      { label: 'Large 50g - 10pcs', price: 500, unit: 'box' },
      { label: 'Large 50g - 20pcs', price: 960, unit: 'box' }
    ],
    storage: 'Room temp 1-2 weeks, refrigerated 1 month',
    shelfLife: '1-2 weeks',
    available: true
  },

  {
    id: 'oatmeal-cookies',
    name: 'Oatmeal Cookies',
    category: 'cookies',
    description: 'Chewy oatmeal cookies.',
    images: [],
    variants: [
      { label: 'Regular 25g - 5pcs', price: 160, unit: 'box' },
      { label: 'Regular 25g - 10pcs', price: 300, unit: 'box' },
      { label: 'Regular 25g - 20pcs', price: 580, unit: 'box' },
      { label: 'Large 50g - 5pcs', price: 320, unit: 'box' },
      { label: 'Large 50g - 10pcs', price: 600, unit: 'box' },
      { label: 'Large 50g - 20pcs', price: 1160, unit: 'box' }
    ],
    storage: 'Room temp 1-2 weeks, refrigerated 1 month',
    shelfLife: '1-2 weeks',
    available: true
  }
];

function getMockData() {
  if (typeof window === 'undefined') return { products: SEED_PRODUCTS, deliveries: {}, orders: [], inquiries: [], addons: [] as Addon[] };
  
  let products = localStorage.getItem('cb_products');
  let deliveries = localStorage.getItem('cb_deliveries');
  let orders = localStorage.getItem('cb_orders');
  let inquiries = localStorage.getItem('cb_inquiries');
  let addons = localStorage.getItem('cb_addons');

  if (!products) {
    localStorage.setItem('cb_products', JSON.stringify(SEED_PRODUCTS));
    products = JSON.stringify(SEED_PRODUCTS);
  }
  if (!deliveries) {
    localStorage.setItem('cb_deliveries', JSON.stringify({}));
    deliveries = '{}';
  }
  if (!orders) {
    localStorage.setItem('cb_orders', JSON.stringify([]));
    orders = '[]';
  }
  if (!inquiries) {
    localStorage.setItem('cb_inquiries', JSON.stringify([]));
    inquiries = '[]';
  }
  if (!addons) {
    localStorage.setItem('cb_addons', JSON.stringify([]));
    addons = '[]';
  }

  return {
    products: JSON.parse(products) as Product[],
    deliveries: JSON.parse(deliveries) as Record<string, number>,
    orders: JSON.parse(orders) as Order[],
    inquiries: JSON.parse(inquiries) as Inquiry[],
    addons: JSON.parse(addons) as Addon[]
  };
}

function saveMockData(data: { products: Product[]; deliveries: Record<string, number>; orders: Order[]; inquiries: Inquiry[]; addons: Addon[] }) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('cb_products', JSON.stringify(data.products));
  localStorage.setItem('cb_deliveries', JSON.stringify(data.deliveries));
  localStorage.setItem('cb_orders', JSON.stringify(data.orders));
  localStorage.setItem('cb_inquiries', JSON.stringify(data.inquiries));
  localStorage.setItem('cb_addons', JSON.stringify(data.addons));
}

// 1. PRODUCTS MANAGEMENT
export async function getAllProducts(): Promise<Product[]> {
  if (isMockFirebase || !db) {
    return getMockData().products;
  }
  try {
    const snapshot = await getDocs(collection(db, 'products'));
    const productsList: Product[] = [];
    snapshot.forEach(doc => {
      productsList.push({ id: doc.id, ...doc.data() } as Product);
    });
    if (productsList.length === 0) {
      return SEED_PRODUCTS;
    }
    return productsList;
  } catch (error) {
    console.error('Error fetching all products from Firestore:', error);
    return getMockData().products;
  }
}

export async function saveProduct(product: Product): Promise<{ success: boolean; error?: string }> {
  if (isMockFirebase || !db) {
    const data = getMockData();
    const idx = data.products.findIndex(p => p.id === product.id);
    if (idx > -1) {
      data.products[idx] = product;
    } else {
      data.products.push(product);
    }
    saveMockData(data);
    return { success: true };
  }

  try {
    const docRef = doc(db, 'products', product.id);
    const { id, ...dataToSave } = product;
    await setDoc(docRef, dataToSave);
    return { success: true };
  } catch (error: any) {
    console.error('Error saving product in Firestore:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteProduct(productId: string): Promise<{ success: boolean; error?: string }> {
  if (isMockFirebase || !db) {
    const data = getMockData();
    data.products = data.products.filter(p => p.id !== productId);
    saveMockData(data);
    return { success: true };
  }

  try {
    await deleteDoc(doc(db, 'products', productId));
    return { success: true };
  } catch (error: any) {
    console.error('Error deleting product from Firestore:', error);
    return { success: false, error: error.message };
  }
}

// 2. DELIVERIES AND CALENDAR
export async function getDeliveriesForCalendar(): Promise<Record<string, number>> {
  if (isMockFirebase || !db) {
    return getMockData().deliveries;
  }

  try {
    const snapshot = await getDocs(collection(db, 'deliveries'));
    const deliveriesMap: Record<string, number> = {};
    snapshot.forEach(doc => {
      deliveriesMap[doc.id] = doc.data().count || 0;
    });
    return deliveriesMap;
  } catch (error) {
    console.error('Error getting deliveries map:', error);
    return getMockData().deliveries;
  }
}

export async function setDeliveryCount(date: string, count: number): Promise<{ success: boolean; error?: string }> {
  if (isMockFirebase || !db) {
    const data = getMockData();
    data.deliveries[date] = count;
    saveMockData(data);
    return { success: true };
  }

  try {
    const docRef = doc(db, 'deliveries', date);
    await setDoc(docRef, { count }, { merge: true });
    return { success: true };
  } catch (error: any) {
    console.error('Error writing delivery count:', error);
    return { success: false, error: error.message };
  }
}

// 3. ORDERS
export async function getRecentOrders(limitCount: number = 20): Promise<Order[]> {
  if (isMockFirebase || !db) {
    const data = getMockData();
    return data.orders.sort((a, b) => b.createdAt - a.createdAt).slice(0, limitCount);
  }

  try {
    // Standard firebase query
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(limitCount));
    const snapshot = await getDocs(q);
    const ordersList: Order[] = [];
    snapshot.forEach(doc => {
      ordersList.push({ id: doc.id, ...doc.data() } as Order);
    });
    return ordersList;
  } catch (error) {
    console.error('Error fetching recent orders:', error);
    // Fallback if order list doesn't compile or needs index
    try {
      const snapshot = await getDocs(collection(db, 'orders'));
      const list: Order[] = [];
      snapshot.forEach(doc => {
        list.push({ id: doc.id, ...doc.data() } as Order);
      });
      return list.sort((a, b) => b.createdAt - a.createdAt).slice(0, limitCount);
    } catch {
      return getMockData().orders.sort((a, b) => b.createdAt - a.createdAt).slice(0, limitCount);
    }
  }
}

export async function updateOrderStatus(orderId: string, status: 'pending' | 'confirmed' | 'cancelled'): Promise<{ success: boolean; error?: string }> {
  if (isMockFirebase || !db) {
    const data = getMockData();
    const idx = data.orders.findIndex(o => o.id === orderId);
    if (idx > -1) {
      data.orders[idx].status = status;
      saveMockData(data);
      return { success: true };
    }
    return { success: false, error: 'Order not found' };
  }

  try {
    const docRef = doc(db, 'orders', orderId);
    await updateDoc(docRef, { status });
    return { success: true };
  } catch (error: any) {
    console.error('Error updating order status:', error);
    return { success: false, error: error.message };
  }
}

// 5. BLOCKED DATES CONFIG (blockedDates/config)
export interface BlockedDatesConfig {
  blockedDays: number[];    // recurring blocked weekdays: 0=Sun … 6=Sat
  blockedDates: string[];   // one-off blocked dates in YYYY-MM-DD format
  overrideDates: string[];  // force-open dates in YYYY-MM-DD format
}

const BLOCKED_DATES_CONFIG_KEY = 'cb_blocked_dates_config';
const BLOCKED_DATES_DOC_PATH = 'blockedDates/config';

const DEFAULT_BLOCKED_DATES_CONFIG: BlockedDatesConfig = {
  blockedDays: [],
  blockedDates: [],
  overrideDates: [],
};

export async function getBlockedDatesConfig(): Promise<BlockedDatesConfig> {
  if (isMockFirebase || !db) {
    if (typeof window === 'undefined') return { ...DEFAULT_BLOCKED_DATES_CONFIG };
    const stored = localStorage.getItem(BLOCKED_DATES_CONFIG_KEY);
    if (!stored) return { ...DEFAULT_BLOCKED_DATES_CONFIG };
    return JSON.parse(stored) as BlockedDatesConfig;
  }

  try {
    const docRef = doc(db, 'blockedDates', 'config');
    const snapshot = await getDoc(docRef);
    if (!snapshot.exists()) return { ...DEFAULT_BLOCKED_DATES_CONFIG };
    return snapshot.data() as BlockedDatesConfig;
  } catch (error) {
    console.error('Error fetching blocked dates config from Firestore:', error);
    return { ...DEFAULT_BLOCKED_DATES_CONFIG };
  }
}

export async function saveBlockedDatesConfig(config: BlockedDatesConfig): Promise<{ success: boolean; error?: string }> {
  if (isMockFirebase || !db) {
    if (typeof window !== 'undefined') {
      localStorage.setItem(BLOCKED_DATES_CONFIG_KEY, JSON.stringify(config));
    }
    return { success: true };
  }

  try {
    const docRef = doc(db, 'blockedDates', 'config');
    await setDoc(docRef, config, { merge: true });
    return { success: true };
  } catch (error: any) {
    console.error('Error saving blocked dates config to Firestore:', error);
    return { success: false, error: error.message };
  }
}

// 5. REVENUE CONFIG
export type RevenueConfig = Record<string, number>;

export async function getRevenueConfig(): Promise<RevenueConfig> {
  if (isMockFirebase || !db) {
    if (typeof window === 'undefined') return {};
    const raw = localStorage.getItem('cb_revenue_config');
    return raw ? (JSON.parse(raw) as RevenueConfig) : {};
  }

  try {
    const docRef = doc(db, 'revenueConfig', 'products');
    const snap = await getDoc(docRef);
    return snap.exists() ? (snap.data() as RevenueConfig) : {};
  } catch (error) {
    console.error('Error fetching revenue config:', error);
    return {};
  }
}

export async function saveRevenueConfig(config: RevenueConfig): Promise<{ success: boolean; error?: string }> {
  if (isMockFirebase || !db) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('cb_revenue_config', JSON.stringify(config));
    }
    return { success: true };
  }

  try {
    const docRef = doc(db, 'revenueConfig', 'products');
    await setDoc(docRef, config, { merge: true });
    return { success: true };
  } catch (error: any) {
    console.error('Error saving revenue config:', error);
    return { success: false, error: error.message };
  }
}

// 4. INQUIRIES
export async function getRecentInquiries(limitCount: number = 20): Promise<Inquiry[]> {
  if (isMockFirebase || !db) {
    const data = getMockData();
    return data.inquiries.sort((a, b) => b.createdAt - a.createdAt).slice(0, limitCount);
  }

  try {
    const q = query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(limitCount));
    const snapshot = await getDocs(q);
    const inquiriesList: Inquiry[] = [];
    snapshot.forEach(doc => {
      inquiriesList.push({ id: doc.id, ...doc.data() } as Inquiry);
    });
    return inquiriesList;
  } catch (error) {
    console.error('Error fetching inquiries:', error);
    try {
      const snapshot = await getDocs(collection(db, 'inquiries'));
      const list: Inquiry[] = [];
      snapshot.forEach(doc => {
        list.push({ id: doc.id, ...doc.data() } as Inquiry);
      });
      return list.sort((a, b) => b.createdAt - a.createdAt).slice(0, limitCount);
    } catch {
      return getMockData().inquiries.sort((a, b) => b.createdAt - a.createdAt).slice(0, limitCount);
    }
  }
}

// 6. ADDONS
export async function getAllAddons(): Promise<Addon[]> {
  if (isMockFirebase || !db) {
    return getMockData().addons.map(addon => ({
      ...addon,
      available: addon.available !== false
    }));
  }

  try {
    const snapshot = await getDocs(collection(db, 'addons'));
    const addonsList: Addon[] = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      addonsList.push({
        id: doc.id,
        ...data,
        available: data.available !== false
      } as Addon);
    });
    return addonsList;
  } catch (error) {
    console.error('Error fetching addons from Firestore:', error);
    return getMockData().addons.map(addon => ({
      ...addon,
      available: addon.available !== false
    }));
  }
}

export async function saveAddon(addon: Addon): Promise<{ success: boolean; error?: string }> {
  if (isMockFirebase || !db) {
    const data = getMockData();
    const idx = data.addons.findIndex(a => a.id === addon.id);
    if (idx > -1) {
      data.addons[idx] = addon;
    } else {
      data.addons.push(addon);
    }
    saveMockData(data);
    return { success: true };
  }

  try {
    const docRef = doc(db, 'addons', addon.id);
    const { id, ...dataToSave } = addon;
    await setDoc(docRef, dataToSave);
    return { success: true };
  } catch (error: any) {
    console.error('Error saving addon to Firestore:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteAddon(addonId: string): Promise<{ success: boolean; error?: string }> {
  if (isMockFirebase || !db) {
    const data = getMockData();
    data.addons = data.addons.filter(a => a.id !== addonId);
    saveMockData(data);
    return { success: true };
  }

  try {
    await deleteDoc(doc(db, 'addons', addonId));
    return { success: true };
  } catch (error: any) {
    console.error('Error deleting addon from Firestore:', error);
    return { success: false, error: error.message };
  }
}
