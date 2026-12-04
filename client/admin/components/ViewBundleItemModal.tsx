"use client";

import React from "react";
import { X, Edit, Layers } from "lucide-react";
import { useAdmin } from "../context/AdminContext";

export default function ViewBundleItemModal() {
    const {
        selectedBundleItemForView,
        setSelectedBundleItemForView,
        setSelectedBundleItemForEdit,
        bundles,
        productVariants,
        products,
    } = useAdmin();

    if (!selectedBundleItemForView) return null;

    const item = selectedBundleItemForView as any;

    const bundleId =
        item.bundle_id ?? (typeof item.bundle === "object" ? item.bundle?.id : item.bundle);
    const variantId =
        item.product_variant_id ??
        (typeof item.product_variant === "object"
            ? item.product_variant?.id
            : item.product_variant);

    const matchedBundle = bundles.find((b: any) => Number(b.id) === Number(bundleId));
    const matchedVariant = productVariants.find(
        (v: any) => Number(v.id) === Number(variantId)
    );

    const parentProductId =
        matchedVariant?.product_id ??
        (typeof matchedVariant?.product === "object"
            ? (matchedVariant.product as any)?.id
            : matchedVariant?.product);
    const matchedProduct = products.find(
        (p: any) => Number(p.id) === Number(parentProductId)
    );

    const resolvedBundleName =
        matchedBundle?.name ||
        (typeof item.bundle === "object" ? item.bundle?.name : null) ||
        item.bundle_name ||
        (bundleId ? `Bundle #${bundleId}` : "N/A");

    const resolvedProductName =
        matchedProduct?.name ||
        (typeof matchedVariant?.product === "object"
            ? (matchedVariant.product as any)?.name
            : null) ||
        item.product_name ||
        "N/A";

    const resolvedSku =
        matchedVariant?.sku ||
        (typeof item.product_variant === "object"
            ? item.product_variant?.sku
            : null) ||
        item.product_variant_sku ||
        (variantId ? `Variant #${variantId}` : "N/A");

    const variantLabel = `${resolvedProductName} (${resolvedSku})`;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="relative w-full max-w-xl rounded-2xl border border-[#2E3A47] bg-[#1C2434] p-4 sm:p-8 shadow-2xl overflow-y-auto max-h-[90vh]">
                {/* Header */}
                <div className="flex items-start justify-between pb-4 border-b border-[#2E3A47] gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                            <Layers className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                            <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white break-words">
                                Bundle Item #{item.id}
                            </h3>
                            <p className="text-xs text-[#8A99AD] truncate">
                                {item.quantity ?? 1}x {variantLabel} in {resolvedBundleName}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => setSelectedBundleItemForView(null)}
                        className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg text-[#8A99AD] hover:bg-[#24303F] hover:text-white transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="mt-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-3">
                            <span className="text-[10px] sm:text-[11px] text-[#8A99AD] block uppercase font-medium">
                                Quantity
                            </span>
                            <span className="text-base sm:text-xl font-bold text-white mt-0.5 block">
                                {item.quantity ?? 1}{" "}
                                <span className="text-xs font-normal text-[#8A99AD]">units</span>
                            </span>
                        </div>

                        <div className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-3">
                            <span className="text-[10px] sm:text-[11px] text-[#8A99AD] block uppercase font-medium">
                                Bundle ID
                            </span>
                            <span className="text-base sm:text-xl font-bold text-white mt-0.5 block font-mono">
                                #{bundleId ?? "—"}
                            </span>
                        </div>
                    </div>

                    <div className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-4 space-y-3 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="min-w-0">
                                <span className="text-[#8A99AD] block mb-0.5 text-[11px]">Bundle</span>
                                <span className="text-white font-semibold truncate block">
                                    {resolvedBundleName}
                                </span>
                            </div>

                            <div className="min-w-0">
                                <span className="text-[#8A99AD] block mb-0.5 text-[11px]">
                                    Product Variant (Product &amp; SKU)
                                </span>
                                <span className="text-white font-semibold truncate block">
                                    {variantLabel}
                                </span>
                            </div>

                            <div className="min-w-0">
                                <span className="text-[#8A99AD] block mb-0.5 text-[11px]">Product Name</span>
                                <span className="text-[#DEE4EE] truncate block">{resolvedProductName}</span>
                            </div>

                            <div className="min-w-0">
                                <span className="text-[#8A99AD] block mb-0.5 text-[11px]">Variant SKU</span>
                                <span className="text-[#DEE4EE] font-mono truncate block">{resolvedSku}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer Actions */}
                <div className="mt-5 flex items-center justify-end gap-2.5 pt-4 border-t border-[#2E3A47]">
                    <button
                        type="button"
                        onClick={() => setSelectedBundleItemForView(null)}
                        className="flex-1 sm:flex-none rounded-lg border border-[#2E3A47] bg-[#24303F] px-4 py-2.5 text-xs font-semibold text-[#DEE4EE] hover:bg-[#333A48] transition-colors"
                    >
                        Close
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            const current = selectedBundleItemForView;
                            setSelectedBundleItemForView(null);
                            setSelectedBundleItemForEdit(current);
                        }}
                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md hover:bg-blue-700 transition-colors"
                    >
                        <Edit className="h-4 w-4" />
                        <span>Edit Bundle Item</span>
                    </button>
                </div>
            </div>
        </div>
    );
}