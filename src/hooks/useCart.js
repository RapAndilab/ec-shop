import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';

export function useCart() {
  const { currentUser } = useAuth();
  const [cartItems, setCartItems] = useState([]);
  const [cartLoading, setCartLoading] = useState(false);

  useEffect(() => {
    if (!currentUser) {
      setCartItems([]);
      return;
    }
    loadCart();
  }, [currentUser]);

  async function loadCart() {
    if (!currentUser) return;
    setCartLoading(true);
    try {
      const snap = await getDoc(doc(db, 'carts', currentUser.uid));
      if (snap.exists()) {
        setCartItems(snap.data().items || []);
      } else {
        setCartItems([]);
      }
    } catch (err) {
      console.error('loadCart error:', err);
    } finally {
      setCartLoading(false);
    }
  }

  async function saveCart(items) {
    if (!currentUser) return;
    await setDoc(doc(db, 'carts', currentUser.uid), {
      buyerId: currentUser.uid,
      items,
      updatedAt: serverTimestamp(),
    });
    setCartItems(items);
  }

  async function addToCart(product) {
    const existing = cartItems.find((i) => i.productId === product.productId);
    let updated;
    if (existing) {
      if (existing.quantity >= product.stockQuantity) {
        throw new Error('Not enough stock');
      }
      updated = cartItems.map((i) =>
        i.productId === product.productId ? { ...i, quantity: i.quantity + 1 } : i
      );
    } else {
      updated = [
        ...cartItems,
        {
          productId: product.productId,
          sellerId: product.sellerId,
          name: product.name,
          price: product.price,
          quantity: 1,
          imageURL: product.images?.[0] || '',
        },
      ];
    }
    await saveCart(updated);
  }

  async function updateQuantity(productId, quantity, maxStock) {
    if (quantity < 1) return removeFromCart(productId);
    if (quantity > maxStock) throw new Error('Not enough stock');
    const updated = cartItems.map((i) =>
      i.productId === productId ? { ...i, quantity } : i
    );
    await saveCart(updated);
  }

  async function removeFromCart(productId) {
    const updated = cartItems.filter((i) => i.productId !== productId);
    await saveCart(updated);
  }

  async function clearCart() {
    await saveCart([]);
  }

  const cartTotal = cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  return {
    cartItems,
    cartLoading,
    cartTotal,
    cartCount,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    loadCart,
  };
}
