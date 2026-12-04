"use client";

import React, { useState, useEffect, useMemo } from "react";
import { X, Save, Edit3 } from "lucide-react";
import { useAdmin } from "../context/AdminContext";

export default function EditBundleItemModal() {
    const {
        selectedBundleItemForEdit,
        setSelectedBundleItemForEdit,
        bundles,
        productVariants,
        products,
        bundleItems,
        updateBundleItem,
    } = useAdmin();

    const [formData, setFormData] = useState({
        bundle: "",
        product_variant: "",
        quantity: "1",
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const variantOptions = useMemo(() => {
        return productVariants.map((v: any) => {
            const prodId =
                v.product_id ?? (typeof v.product === "object" ? v.product?.id : v.product);
            const matchedProduct = products.find((p: any) => Number(p.id) === Number(prodId));
            const prodName =
                matchedProduct?.name ||
                (typeof v.product === "object" ? v.product?.name : null) ||
                v.product_name ||
                "Product";
            const sku = v.sku || `Variant #${v.id}`;
            return {
                id: v.id,
                label: `${prodName} (${sku})`,
            };
        });
    }, [productVariants, products]);

    useEffect(() => {
        if (selectedBundleItemForEdit) {
            const item = selectedBundleItemForEdit as any;
            const bId =
                item.bundle_id ??
                (typeof item.bundle === "object" ? item.bundle?.id : item.bundle) ??
                "";
            const vId =
                item.product_variant_id ??
                (typeof item.product_variant === "object"
                    ? item.product_variant?.id
                    : item.product_variant) ??
                "";

            setFormData({
                bundle: bId ? String(bId) : "",
                product_variant: vId ? String(vId) : "",
                quantity: item.quantity !== undefined ? String(item.quantity) : "1",
            });
            setErrorMsg(null);
        }
    }, [selectedBundleItemForEdit]);

    if (!selectedBundleItemForEdit) return null;

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setErrorMsg(null);

        try {
            const bundleId = Number(formData.bundle);
            const variantId = Number(formData.product_variant);
            const qty = Number(formData.quantity);

            if (!bundleId || !variantId) {
                setErrorMsg("Please select both a Bundle and a Product Variant.");
                setIsSubmitting(false);
                return;
            }

            if (!Number.isInteger(qty) || qty < 1) {
                setErrorMsg("Quantity must be a positive integer (at least 1).");
                setIsSubmitting(false);
                return;
            }

            // Check unique_together = ('bundle', 'product_variant') excluding current record
            const duplicate = bundleItems.find((bi: any) => {
                if (String(bi.id) === String(selectedBundleItemForEdit.id)) return false;
                const bId =
                    bi.bundle_id ?? (typeof bi.bundle === "object" ? bi.bundle?.id : bi.bundle);
                const vId =
                    bi.product_variant_id ??
                    (typeof bi.product_variant === "object"
                        ? bi.product_variant?.id
                        : bi.product_variant);
                return Number(bId) === bundleId && Number(vId) === variantId;
            });

            if (duplicate) {
                setErrorMsg(
                    "Another item with this Bundle and Product Variant already exists."
                );
                setIsSubmitting(false);
                return;
            }

            await updateBundleItem(selectedBundleItemForEdit.id, {
                bundle: bundleId,
                product_variant: variantId,
                quantity: qty,
            });

            setSelectedBundleItemForEdit(null);
        } catch (err: any) {
            console.error("Failed to update bundle item:", err);
            setErrorMsg(err.message || "Failed to update bundle item.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="relative w-full max-w-xl rounded-2xl border border-[#2E3A47] bg-[#1C2434] p-4 sm:p-8 shadow-2xl overflow-y-auto max-h-[90vh]">
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-[#2E3A47]">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
                            <Edit3 className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">Edit Bundle Item</h3>
                            <p className="text-xs text-[#8A99AD]">ID: #{selectedBundleItemForEdit.id}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setSelectedBundleItemForEdit(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8A99AD] hover:bg-[#24303F] hover:text-white transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {errorMsg && (
                    <div className="mt-4 rounded-lg bg-rose-500/10 border border-rose-500/20 p-3 text-xs text-rose-400 font-mono break-words">
                        {errorMsg}
                    </div>
                )}

                {/* Form Body */}
                <form onSubmit={handleSubmit} className="mt-5 space-y-4 text-xs">
                    <div>
                        <label className="mb-1 block text-[#8A99AD] font-medium">Bundle *</label>
                        <select
                            name="bundle"
                            value={formData.bundle}
                            onChange={handleInputChange}
                            required
                            className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2.5 text-white focus:border-blue-500 focus:outline-none"
                        >
                            <option value="">Select Bundle</option>
                            {bundles.map((b: any) => (
                                <option key={b.id} value={b.id}>
                                    {b.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-1 block text-[#8A99AD] font-medium">
                            Product Variant (Product &amp; SKU) *
                        </label>
                        <select
                            name="product_variant"
                            value={formData.product_variant}
                            onChange={handleInputChange}
                            required
                            className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2.5 text-white focus:border-blue-500 focus:outline-none"
                        >
                            <option value="">Select Product Variant</option>
                            {variantOptions.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-1 block text-[#8A99AD] font-medium">Quantity *</label>
                        <input
                            type="number"
                            min="1"
                            step="1"
                            name="quantity"
                            value={formData.quantity}
                            onChange={handleInputChange}
                            required
                            className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2.5 text-white focus:border-blue-500 focus:outline-none"
                        />
                    </div>

                    {/* Submit & Cancel Actions */}
                    <div className="mt-6 flex items-center justify-end gap-2.5 pt-4 border-t border-[#2E3A47]">
                        <button
                            type="button"
                            onClick={() => setSelectedBundleItemForEdit(null)}
                            className="rounded-lg border border-[#2E3A47] bg-[#24303F] px-4 py-2.5 text-xs font-semibold text-[#DEE4EE] hover:bg-[#333A48] transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md hover:bg-blue-700 transition-colors disabled:opacity-50"
                        >
                            <Save className="h-4 w-4" />
                            <span>{isSubmitting ? "Saving..." : "Save Changes"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}