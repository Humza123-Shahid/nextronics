"use client";

import React, { useState, useMemo } from "react";
import { X, Plus, Layers } from "lucide-react";
import { useAdmin } from "../context/AdminContext";

export default function AddBundleItemModal() {
    const {
        isAddBundleItemModalOpen,
        setIsAddBundleItemModalOpen,
        bundles,
        productVariants,
        products,
        bundleItems,
        addBundleItem,
    } = useAdmin();

    const [formData, setFormData] = useState({
        bundle: "",
        product_variant: "",
        quantity: "1",
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // Format ProductVariant options showing Product Name + SKU from ProductVariant & Product tables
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
                prodName,
                sku,
            };
        });
    }, [productVariants, products]);

    if (!isAddBundleItemModalOpen) return null;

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

            // Check unique_together = ('bundle', 'product_variant')
            const duplicate = bundleItems.find(
                (bi: any) => {
                    const bId =
                        bi.bundle_id ?? (typeof bi.bundle === "object" ? bi.bundle?.id : bi.bundle);
                    const vId =
                        bi.product_variant_id ??
                        (typeof bi.product_variant === "object"
                            ? bi.product_variant?.id
                            : bi.product_variant);
                    return Number(bId) === bundleId && Number(vId) === variantId;
                }
            );

            if (duplicate) {
                setErrorMsg(
                    "This Product Variant is already added to the selected Bundle (unique bundle + variant constraint)."
                );
                setIsSubmitting(false);
                return;
            }

            await addBundleItem({
                bundle: bundleId,
                product_variant: variantId,
                quantity: qty,
            });

            setFormData({ bundle: "", product_variant: "", quantity: "1" });
            setIsAddBundleItemModalOpen(false);
        } catch (err: any) {
            console.error("Add Bundle Item Error:", err);
            setErrorMsg(err.message || "Failed to add bundle item. Check backend validations.");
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
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                            <Layers className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">Add Bundle Item</h3>
                            <p className="text-xs text-[#8A99AD]">Assign a product variant and quantity to a bundle</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsAddBundleItemModalOpen(false)}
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
                    {/* Bundle Foreign Key */}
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

                    {/* Product Variant Foreign Key (Product Name + SKU) */}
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

                    {/* Quantity */}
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

                    {/* Actions */}
                    <div className="mt-6 flex items-center justify-end gap-2.5 pt-4 border-t border-[#2E3A47]">
                        <button
                            type="button"
                            onClick={() => setIsAddBundleItemModalOpen(false)}
                            className="rounded-lg border border-[#2E3A47] bg-[#24303F] px-4 py-2.5 text-xs font-semibold text-[#DEE4EE] hover:bg-[#333A48] transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md hover:bg-blue-700 transition-colors disabled:opacity-50"
                        >
                            <Plus className="h-4 w-4" />
                            <span>{isSubmitting ? "Adding..." : "Add Bundle Item"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}