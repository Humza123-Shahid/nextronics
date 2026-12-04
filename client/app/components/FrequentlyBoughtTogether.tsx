'use client';

import { useState } from 'react';
import { getAuthCookie } from "@/app/actions/auth";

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
    const triggerCartUpdate = () => {
        window.dispatchEvent(new Event("cartUpdated"));
    };
    const handleAddBundleToCart = async () => {
        setLoading(true);
        try {
            const selectedItems = allItems.filter((item) =>
                selectedIds.includes(item.id)
            );

            const sessionKey = localStorage.getItem('guest_session_key');
            //const token = localStorage.getItem('access_token');
            const token = await getAuthCookie();
            let latestCartData = null;

            // Call your existing AddToCartView sequentially for each selected variant
            for (const item of selectedItems) {
                const res = await fetch('http://127.0.0.1:8080/api/cart/add/', {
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
                triggerCartUpdate();
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        // <section className="my-8 rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-50 via-white to-blue-50/40 p-6 sm:p-7 shadow-sm text-slate-900"></section>
        <section className="my-8 rounded-2xl border-slate-200/90 from-slate-50 via-white to-blue-50/40 text-slate-900" style={{ marginBlock: '100px' }}>
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div>
                    <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                        Frequently Bought Together
                    </h3>
                    <p className="text-sm text-slate-600 mt-0.5">
                        Pair these items together for a seamless setup.
                    </p>
                </div>

                {discountPercentage > 0 && (
                    <span className="inline-flex items-center rounded-full bg-emerald-100 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-emerald-800 border border-emerald-200">
                        Save {discountPercentage}% on all {allItems.length} items
                    </span>
                )}
            </div>

            {/* Product Cards + Connectors */}
            <div className="flex flex-col lg:flex-row lg:items-stretch gap-3 sm:gap-4 mb-7">
                {allItems.map((item, index) => {
                    const isChecked = selectedIds.includes(item.id);
                    const isPrimary = item.id === primaryVariant.id;

                    return (
                        <div
                            key={item.id}
                            className="flex flex-col lg:flex-row items-center gap-3 sm:gap-4 flex-1"
                        >
                            <div
                                onClick={() => !isPrimary && toggleItem(item.id)}
                                className={`relative flex-1 w-full rounded-xl border p-4 transition-all duration-150 ${isPrimary
                                    ? 'cursor-default border-blue-200 bg-white shadow-xs'
                                    : isChecked
                                        ? 'cursor-pointer border-blue-500 bg-white shadow-xs ring-1 ring-blue-500/20'
                                        : 'cursor-pointer border-slate-200 bg-white/80 opacity-75 hover:opacity-100 hover:border-slate-300'
                                    }`}
                            >
                                {/* Top Row: Badge + Checkbox */}
                                <div className="flex items-center justify-between gap-2 mb-3">
                                    {isPrimary ? (
                                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-blue-700 border border-blue-200/70">
                                            This Item
                                        </span>
                                    ) : (
                                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                                            Add-on
                                        </span>
                                    )}

                                    <input
                                        type="checkbox"
                                        checked={isChecked}
                                        disabled={isPrimary}
                                        onChange={() => toggleItem(item.id)}
                                        onClick={(e) => e.stopPropagation()}
                                        aria-label={`Select ${item.name}`}
                                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-70"
                                    />
                                </div>

                                {/* Product Image */}
                                <div className="mb-3 flex h-28 w-full items-center justify-center rounded-lg bg-slate-100 p-2 overflow-hidden">
                                    {item.image ? (
                                        <img
                                            src={item.image}
                                            alt={item.name}
                                            className="h-full w-full object-contain transition-transform duration-200 hover:scale-105"
                                        />
                                    ) : (
                                        <span className="text-xs font-medium text-slate-500">
                                            No Image
                                        </span>
                                    )}
                                </div>

                                {/* Name & Price */}
                                <div className="space-y-1">
                                    <p className="text-sm font-semibold text-slate-900 line-clamp-2 leading-snug">
                                        {item.name}
                                    </p>
                                    <div className="flex items-center justify-between pt-1">
                                        <span className="text-base font-bold text-slate-900">
                                            ${Number(item.price).toFixed(2)}
                                        </span>
                                        {(item.quantity || 1) > 1 && (
                                            <span className="text-xs font-medium text-slate-500">
                                                Qty: {item.quantity}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Plus Connector */}
                            {index < allItems.length - 1 && (
                                <div
                                    aria-hidden="true"
                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-lg font-bold text-slate-700 shadow-2xs"
                                >
                                    +
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Footer Summary & CTA */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-slate-200 pt-5">
                <div className="space-y-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-sm font-medium text-slate-600">
                            Bundle Total:
                        </span>
                        {discountAmount > 0 && (
                            <span className="text-sm font-medium line-through text-slate-400">
                                ${rawTotal.toFixed(2)}
                            </span>
                        )}
                        <span className="text-2xl font-extrabold text-slate-900">
                            ${finalPrice.toFixed(2)}
                        </span>
                    </div>

                    {discountAmount > 0 ? (
                        <p className="text-xs font-semibold text-emerald-700">
                            You save ${discountAmount.toFixed(2)} with the full bundle
                        </p>
                    ) : (
                        <p className="text-xs text-slate-500">
                            Select all {allItems.length} items to unlock the {discountPercentage}% bundle discount
                        </p>
                    )}
                </div>

                <button
                    type="button"
                    onClick={handleAddBundleToCart}
                    disabled={loading || selectedIds.length === 0}
                    className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {loading
                        ? 'Adding Bundle...'
                        : `Add Selected (${selectedIds.length}) to Cart`}
                </button>
            </div>
        </section>
    );
}
