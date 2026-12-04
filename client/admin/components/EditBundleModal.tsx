"use client";

import React, { useState, useEffect, useMemo } from "react";
import { X, Save, Edit3 } from "lucide-react";
import { useAdmin } from "../context/AdminContext";

export default function EditBundleModal() {
    const {
        selectedBundleForEdit,
        setSelectedBundleForEdit,
        productVariants,
        products,
        updateBundle,
    } = useAdmin();

    const [formData, setFormData] = useState<{
        name: string;
        primary_variant: string;
        discount_type: "PERCENTAGE" | "FIXED";
        discount_value: string;
        is_active: boolean;
    }>({
        name: "",
        primary_variant: "",
        discount_type: "PERCENTAGE",
        discount_value: "",
        is_active: true,
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const variantOptions = useMemo(() => {
        return productVariants.map((variant: any) => {
            const prodId =
                variant.product_id ??
                (typeof variant.product === "object" ? variant.product?.id : variant.product);
            const matchedProduct = products.find((p: any) => Number(p.id) === Number(prodId));
            const prodName =
                matchedProduct?.name ||
                (typeof variant.product === "object" ? variant.product?.name : null) ||
                variant.product_name ||
                "Product";
            const sku = variant.sku || `Variant #${variant.id}`;
            return {
                id: variant.id,
                label: `${prodName} (${sku})`,
            };
        });
    }, [productVariants, products]);

    useEffect(() => {
        if (selectedBundleForEdit) {
            const b = selectedBundleForEdit as any;
            const variantId =
                b.primary_variant_id ??
                (typeof b.primary_variant === "object" ? b.primary_variant?.id : b.primary_variant) ??
                "";

            setFormData({
                name: b.name || "",
                primary_variant: variantId ? String(variantId) : "",
                discount_type: b.discount_type === "FIXED" ? "FIXED" : "PERCENTAGE",
                discount_value:
                    b.discount_value !== undefined && b.discount_value !== null
                        ? String(b.discount_value)
                        : "",
                is_active: Boolean(b.is_active ?? true),
            });
            setErrorMsg(null);
        }
    }, [selectedBundleForEdit]);

    if (!selectedBundleForEdit) return null;

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
        const { name, value, type } = e.target;
        if (type === "checkbox") {
            const checked = (e.target as HTMLInputElement).checked;
            setFormData((prev) => ({ ...prev, [name]: checked }));
        } else {
            setFormData((prev) => ({ ...prev, [name]: value }));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setErrorMsg(null);

        try {
            if (!formData.primary_variant) {
                throw new Error("Please select a primary product variant.");
            }

            const payload = {
                name: formData.name.trim(),
                primary_variant: Number(formData.primary_variant),
                discount_type: formData.discount_type,
                discount_value: Number(formData.discount_value),
                is_active: formData.is_active,
            };

            if (updateBundle) {
                await updateBundle(selectedBundleForEdit.id, payload);
            }
            setSelectedBundleForEdit(null);
        } catch (err: any) {
            console.error("Failed to update bundle:", err);
            setErrorMsg(err.message || "Failed to update bundle.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="relative w-full max-w-2xl rounded-2xl border border-[#2E3A47] bg-[#1C2434] p-4 sm:p-8 shadow-2xl overflow-y-auto max-h-[90vh]">
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-[#2E3A47]">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
                            <Edit3 className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">Edit Bundle</h3>
                            <p className="text-xs text-[#8A99AD]">ID: #{selectedBundleForEdit.id}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setSelectedBundleForEdit(null)}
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
                    {/* Row 1: Bundle Name & Primary Variant FK */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-[#8A99AD] font-medium">Bundle Name *</label>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleInputChange}
                                required
                                className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-[#8A99AD] font-medium">
                                Primary Variant (Product & SKU) *
                            </label>
                            <select
                                name="primary_variant"
                                value={formData.primary_variant}
                                onChange={handleInputChange}
                                required
                                className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                            >
                                <option value="">Select Primary Variant</option>
                                {variantOptions.map((opt) => (
                                    <option key={opt.id} value={opt.id}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Row 2: Discount Type, Discount Value & Is Active */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center pt-1">
                        {/* <div>
                            <label className="mb-1 block text-[#8A99AD] font-medium">Discount Type *</label>
                            <select
                                name="discount_type"
                                value={formData.discount_type}
                                onChange={handleInputChange}
                                className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                            >
                                <option value="PERCENTAGE">Percentage (%)</option>
                                <option value="FIXED">Fixed Amount ($)</option>
                            </select>
                        </div> */}

                        <div>
                            <label className="mb-1 block text-[#8A99AD] font-medium">
                                Discount Value ({formData.discount_type === "PERCENTAGE" ? "%" : "$"}) *
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                name="discount_value"
                                value={formData.discount_value}
                                onChange={handleInputChange}
                                required
                                className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                            />
                        </div>

                        <div className="flex items-center gap-2 pt-4">
                            <input
                                type="checkbox"
                                id="is_active_bundle_edit"
                                name="is_active"
                                checked={formData.is_active}
                                onChange={handleInputChange}
                                className="h-4 w-4 rounded border-[#2E3A47] bg-[#24303F] text-blue-600 focus:ring-0"
                            />
                            <label
                                htmlFor="is_active_bundle_edit"
                                className="text-white font-medium cursor-pointer"
                            >
                                Is Active
                            </label>
                        </div>
                    </div>

                    {/* Submit & Cancel Actions */}
                    <div className="mt-6 flex items-center justify-end gap-2.5 pt-4 border-t border-[#2E3A47]">
                        <button
                            type="button"
                            onClick={() => setSelectedBundleForEdit(null)}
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