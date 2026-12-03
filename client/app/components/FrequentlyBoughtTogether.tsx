'use client';

import { useState } from 'react';

interface VariantItem {
    id: number;
    name: string;
    price: number;
    image: string;
    quantity?: number;
}

interface BundleProps {
    primaryVariant: VariantItem;
    bundleItems: VariantItem[];
    discountPercentage: number;
}

export default function FrequentlyBoughtTogether({
    primaryVariant,
    bundleItems,
    discountPercentage,
}: BundleProps) {
    const [selectedIds, setSelectedIds] = useState<number[]>([
        primaryVariant.id,
        ...bundleItems.map((item) => item.id),
    ]);
    const [loading, setLoading] = useState(false);

    const allItems = [primaryVariant, ...bundleItems];
    const isFullBundleSelected = selectedIds.length === allItems.length;

    const rawTotal = allItems
        .filter((item) => selectedIds.includes(item.id))
        .reduce((sum, item) => sum + Number(item.price) * (item.quantity || 1), 0);

    const discountAmount = isFullBundleSelected
        ? rawTotal * (discountPercentage / 100)
        : 0;

    const finalPrice = rawTotal - discountAmount;

    const toggleItem = (id: number) => {
        if (id === primaryVariant.id) return;
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const handleAddBundleToCart = async () => {
        setLoading(true);
        try {
            const selectedItems = allItems.filter((item) =>
                selectedIds.includes(item.id)
            );

            const sessionKey = localStorage.getItem('session_key');
            const token = localStorage.getItem('access_token');

            let latestCartData = null;

            // Call your existing AddToCartView sequentially for each selected variant
            for (const item of selectedItems) {
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/cart/add/`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    },
                    body: JSON.stringify({
                        product_variant_id: item.id,
                        quantity: item.quantity || 1,
                        ...(sessionKey ? { session_key: sessionKey } : {}),
                    }),
                });

                const data = await res.json();

                if (!res.ok) {
                    alert(data.error || `Failed to add ${item.name} to cart`);
                    return;
                }

                // The final iteration's response will include the applied bundle discount
                latestCartData = data;
            }

            if (latestCartData) {
                // Sync latestCartData with your global Cart Context / Zustand store
                // e.g., setCart(latestCartData);
                alert('Bundle added to cart!');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="border rounded-lg p-6 my-8 bg-gray-50">
            <h3 className="text-xl font-bold mb-1">Frequently Bought Together</h3>
            <p className="text-sm text-green-700 font-medium mb-4">
                Buy all {allItems.length} together and save {discountPercentage}%!
            </p>

            <div className="flex flex-wrap items-center gap-4 mb-6">
                {allItems.map((item, index) => (
                    <div key={item.id} className="flex items-center gap-3">
                        <label className="flex flex-col items-center p-3 bg-white border rounded cursor-pointer">
                            <input
                                type="checkbox"
                                checked={selectedIds.includes(item.id)}
                                disabled={item.id === primaryVariant.id}
                                onChange={() => toggleItem(item.id)}
                                className="mb-2"
                            />
                            <span className="text-sm font-medium">{item.name}</span>
                            <span className="text-sm text-gray-600">${item.price.toFixed(2)}</span>
                        </label>
                        {index < allItems.length - 1 && <span className="text-xl font-bold">+</span>}
                    </div>
                ))}
            </div>

            <div className="flex items-center justify-between border-t pt-4">
                <div>
                    <span className="text-gray-600 text-sm">Total Price: </span>
                    {discountAmount > 0 && (
                        <span className="line-through text-gray-400 mr-2">${rawTotal.toFixed(2)}</span>
                    )}
                    <span className="text-2xl font-bold">${finalPrice.toFixed(2)}</span>
                </div>

                <button
                    onClick={handleAddBundleToCart}
                    disabled={loading}
                    className="bg-blue-600 text-white px-6 py-3 rounded-md font-semibold hover:bg-blue-700 disabled:opacity-50"
                >
                    {loading ? 'Adding...' : `Add Selected (${selectedIds.length}) to Cart`}
                </button>
            </div>
        </div>
    );
}
