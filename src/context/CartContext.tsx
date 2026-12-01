import React, { createContext, useContext, useState, useEffect } from 'react';
import { SelectedOption } from '../shared/types';
import { calculateOrderTotals, calculateUnitPrice, calculateItemSubtotal, calculateItemBludAllocation } from '../shared/pricing';

export interface CartItem {
  cartItemId: string;
  productId: number;
  productName: string;
  productImage: string;
  departmentId: number;
  departmentCode: string;
  basePrice: number;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  bludSubtotal: number;
  selectedOptions: SelectedOption[];
  customDesignFileId?: number;
  customDesignFileName?: string;
  customDesignPreviewUrl?: string;
  notes?: string;
}

export interface CartSeller {
  mode: 'auto' | 'manual';
  studentId?: number;
  studentName?: string;
  departmentId: number;
  departmentCode: string;
}

interface CartContextType {
  items: CartItem[];
  seller: CartSeller | null;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  addItem: (item: Omit<CartItem, 'cartItemId' | 'subtotal' | 'bludSubtotal'>, seller: CartSeller) => { success: boolean; conflict?: string };
  removeItem: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, newQuantity: number) => void;
  clearCart: () => void;
  totalProductValue: number;
  totalBludAllocation: number;
  studentEarnings: number;
  totalQuantity: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('blud_cart_items');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [seller, setSeller] = useState<CartSeller | null>(() => {
    try {
      const saved = localStorage.getItem('blud_cart_seller');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [isOpen, setIsOpen] = useState<boolean>(false);

  useEffect(() => {
    localStorage.setItem('blud_cart_items', JSON.stringify(items));
    localStorage.setItem('blud_cart_seller', JSON.stringify(seller));
  }, [items, seller]);

  const addItem = (
    itemData: Omit<CartItem, 'cartItemId' | 'subtotal' | 'bludSubtotal'>,
    incomingSeller: CartSeller
  ) => {
    // Single seller rule: If cart has items and seller is different, reject with clear explanation
    if (items.length > 0 && seller) {
      const isDifferentDept = seller.departmentId !== incomingSeller.departmentId;
      const isDifferentSeller =
        seller.mode === 'manual' &&
        incomingSeller.mode === 'manual' &&
        seller.studentId !== incomingSeller.studentId;

      if (isDifferentDept || isDifferentSeller) {
        const currentSellerDesc =
          seller.mode === 'manual'
            ? `siswa ${seller.studentName} (${seller.departmentCode})`
            : `jurusan ${seller.departmentCode} (Pilihan Otomatis)`;
        const newSellerDesc =
          incomingSeller.mode === 'manual'
            ? `siswa ${incomingSeller.studentName} (${incomingSeller.departmentCode})`
            : `jurusan ${incomingSeller.departmentCode} (Pilihan Otomatis)`;

        return {
          success: false,
          conflict: `Keranjang Anda saat ini berisi pesanan dari ${currentSellerDesc}. Sesuai ketentuan BLUD, satu transaksi hanya dapat diproses untuk satu penjual. Harap selesaikan checkout pesanan yang ada terlebih dahulu, atau kosongkan keranjang untuk memesan dari ${newSellerDesc}.`,
        };
      }
    }

    const subtotal = calculateItemSubtotal(itemData.unitPrice, itemData.quantity);
    const bludSubtotal = calculateItemBludAllocation(itemData.quantity);

    const cartItemId = `${itemData.productId}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newItem: CartItem = {
      ...itemData,
      cartItemId,
      subtotal,
      bludSubtotal,
    };

    setItems((prev) => [...prev, newItem]);
    if (!seller) {
      setSeller(incomingSeller);
    }
    setIsOpen(true);
    return { success: true };
  };

  const removeItem = (cartItemId: string) => {
    setItems((prev) => {
      const updated = prev.filter((i) => i.cartItemId !== cartItemId);
      if (updated.length === 0) {
        setSeller(null);
      }
      return updated;
    });
  };

  const updateQuantity = (cartItemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeItem(cartItemId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => {
        if (i.cartItemId === cartItemId) {
          const qty = Math.max(1, Math.floor(newQuantity));
          return {
            ...i,
            quantity: qty,
            subtotal: calculateItemSubtotal(i.unitPrice, qty),
            bludSubtotal: calculateItemBludAllocation(qty),
          };
        }
        return i;
      })
    );
  };

  const clearCart = () => {
    setItems([]);
    setSeller(null);
    localStorage.removeItem('blud_cart_items');
    localStorage.removeItem('blud_cart_seller');
  };

  const totals = calculateOrderTotals(items);

  return (
    <CartContext.Provider
      value={{
        items,
        seller,
        isOpen,
        setIsOpen,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        totalProductValue: totals.totalProductValue,
        totalBludAllocation: totals.totalBludAllocation,
        studentEarnings: totals.studentEarnings,
        totalQuantity: totals.totalQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
