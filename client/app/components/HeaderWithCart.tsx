'use client';

import React, { useState, useEffect } from 'react';
import { getAuthCookie } from '@/app/actions/auth';
import CommonHeader from './CommonHeader';
import CartDrawer from './CartDrawer';
import { type Cart } from '../types/cart';

export default function HeaderWithCart() {
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [cart, setCart] = useState<Cart | null>(null);

    const fetchCart = async () => {
        try {
            const token = await getAuthCookie();
            const guestSessionKey = localStorage.getItem('guest_session_key');
            const headers: Record<string, string> = { 'Content-Type': 'application/json' };

            if (token && token !== 'null' && token !== 'undefined' && token.trim() !== '') {
                headers['Authorization'] = `Bearer ${token}`;
            } else if (guestSessionKey && guestSessionKey !== 'null' && guestSessionKey !== 'undefined') {
                headers['X-Guest-Session-Key'] = guestSessionKey;
            }

            const res = await fetch('http://127.0.0.1:8080/api/carts/', {
                method: 'GET',
                // headers: {
                //     'Authorization': `Bearer ${token}`,
                //     'Content-Type': 'application/json'
                // }
                headers: headers,
            });
            if (res.ok) {
                const data = await res.json();
                setCart(Array.isArray(data) ? data[0] : data);
            }
        } catch (err) {
            console.error('Failed to fetch cart:', err);
        }
    };

    useEffect(() => {
        fetchCart();
        window.addEventListener('cartUpdated', fetchCart);
        return () => window.removeEventListener('cartUpdated', fetchCart);
    }, []);

    return (
        <>
            <CommonHeader onCartClick={() => setIsCartOpen(true)} />
            <CartDrawer
                isOpen={isCartOpen}
                onClose={() => setIsCartOpen(false)}
                cart={cart}
            />
        </>
    );
}
