import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { buildCustomizationKey, summarizeCustomizations } from '../utils/format';

const CART_STORAGE_KEY = 'swiggyevents_cart_v1';

const CartContext = createContext(null);

function loadInitialCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        stall: parsed.stall || null,
        items: Array.isArray(parsed.items) ? parsed.items : [],
      };
    }
  } catch {
    // ignore corrupted storage
  }
  return { stall: null, items: [] };
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(loadInitialCart);
  const [pendingSwitch, setPendingSwitch] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  const addItemInternal = (stall, menuItem, quantity, customizations, dietaryNotes, unitPrice) => {
    const lineKey = `${menuItem.id}::${buildCustomizationKey(customizations, dietaryNotes)}`;
    const summary = summarizeCustomizations(customizations);

    setCart((prev) => {
      const baseItems = prev.stall && prev.stall.id === stall.id ? prev.items : [];
      const existingIdx = baseItems.findIndex((item) => item.lineKey === lineKey);
      let nextItems;
      if (existingIdx >= 0) {
        nextItems = baseItems.map((item, idx) =>
          idx === existingIdx ? { ...item, quantity: item.quantity + quantity } : item
        );
      } else {
        nextItems = [
          ...baseItems,
          {
            lineKey,
            menuItemId: menuItem.id,
            name: menuItem.name,
            veg: menuItem.veg,
            unitPrice,
            quantity,
            customizations,
            customizationsSummary: summary,
            dietaryNotes: (dietaryNotes || '').trim(),
          },
        ];
      }
      return {
        stall: {
          id: stall.id,
          name: stall.name,
          emoji: stall.emoji,
          location: stall.location,
        },
        items: nextItems,
      };
    });
  };

  const addToCart = (stall, menuItem, quantity = 1, customizations = {}, dietaryNotes = '', unitPrice = null) => {
    const computedPrice = unitPrice ?? Number(menuItem.price);
    if (cart.stall && cart.stall.id !== stall.id && cart.items.length > 0) {
      setPendingSwitch({
        stall,
        menuItem,
        quantity,
        customizations,
        dietaryNotes,
        unitPrice: computedPrice,
      });
      return false;
    }
    addItemInternal(stall, menuItem, quantity, customizations, dietaryNotes, computedPrice);
    return true;
  };

  const confirmStallSwitch = () => {
    if (!pendingSwitch) return;
    const { stall, menuItem, quantity, customizations, dietaryNotes, unitPrice } = pendingSwitch;
    addItemInternal(stall, menuItem, quantity, customizations, dietaryNotes, unitPrice);
    setPendingSwitch(null);
  };

  const cancelStallSwitch = () => setPendingSwitch(null);

  const updateQuantity = (lineKey, delta) => {
    setCart((prev) => {
      const nextItems = prev.items
        .map((item) => (item.lineKey === lineKey ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0);
      return {
        stall: nextItems.length > 0 ? prev.stall : null,
        items: nextItems,
      };
    });
  };

  const clearCart = () => setCart({ stall: null, items: [] });

  const totals = useMemo(() => {
    const itemCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = cart.items.reduce((sum, i) => sum + Number(i.unitPrice) * i.quantity, 0);
    return { itemCount, subtotal };
  }, [cart.items]);

  return (
    <CartContext.Provider
      value={{
        cart,
        totals,
        addToCart,
        updateQuantity,
        clearCart,
        pendingSwitch,
        confirmStallSwitch,
        cancelStallSwitch,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
