"use client";

import React, { useState, useEffect } from "react";
import { X, Save, Edit3 } from "lucide-react";
import { useAdmin } from "../context/AdminContext";

// Format ISO timestamp string to YYYY-MM-DDTHH:mm for datetime-local input
const formatIsoToDateTimeLocal = (isoStr?: string) => {
    if (!isoStr) return "";
    const date = new Date(isoStr);
    if (isNaN(date.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
        date.getHours()
    )}:${pad(date.getMinutes())}`;
};

export default function EditCouponModal() {
    const {
        selectedCouponForEdit,
        setSelectedCouponForEdit,
        updateCoupon,
    } = useAdmin();

    const [formData, setFormData] = useState({
        code: "",
        discount_type: "percentage" as "percentage" | "flat",
        discount_value: "",
        min_order_amount: "0.00",
        valid_from: "",
        expiry_date: "",
        usage_limit: "",
        used_count: "0",
        is_active: true,
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    useEffect(() => {
        if (selectedCouponForEdit) {
            setErrorMsg(null);
            setFormData({
                code: selectedCouponForEdit.code || "",
                discount_type: selectedCouponForEdit.discount_type || "percentage",
                discount_value:
                    selectedCouponForEdit.discount_value !== undefined
                        ? String(selectedCouponForEdit.discount_value)
                        : "",
                min_order_amount:
                    selectedCouponForEdit.min_order_amount !== undefined
                        ? String(selectedCouponForEdit.min_order_amount)
                        : "0.00",
                valid_from: formatIsoToDateTimeLocal(selectedCouponForEdit.valid_from),
                expiry_date: formatIsoToDateTimeLocal(selectedCouponForEdit.expiry_date),
                usage_limit:
                    selectedCouponForEdit.usage_limit !== null &&
                        selectedCouponForEdit.usage_limit !== undefined
                        ? String(selectedCouponForEdit.usage_limit)
                        : "",
                used_count:
                    selectedCouponForEdit.used_count !== undefined
                        ? String(selectedCouponForEdit.used_count)
                        : "0",
                is_active: Boolean(selectedCouponForEdit.is_active),
            });
        }
    }, [selectedCouponForEdit]);

    if (!selectedCouponForEdit) return null;

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
        const { name, value, type } = e.target;
        if (type === "checkbox") {
            const checked = (e.target as HTMLInputElement).checked;
            setFormData((prev) => ({ ...prev, [name]: checked }));
        } else if (name === "code") {
            setFormData((prev) => ({ ...prev, code: value.toUpperCase() }));
        } else {
            setFormData((prev) => ({ ...prev, [name]: value }));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setErrorMsg(null);

        try {
            const discountVal = Number(formData.discount_value);
            if (isNaN(discountVal) || discountVal <= 0) {
                throw new Error("Discount value must be greater than 0.");
            }

            const usageLimit =
                formData.usage_limit.trim() !== "" ? Number(formData.usage_limit) : null;
            const usedCount = Number(formData.used_count) || 0;

            if (usageLimit !== null && usedCount > usageLimit) {
                throw new Error("Used count cannot exceed usage limit.");
            }

            const payload = {
                code: formData.code.trim().toUpperCase(),
                discount_type: formData.discount_type,
                discount_value: discountVal.toFixed(2),
                min_order_amount: Number(formData.min_order_amount || 0).toFixed(2),
                valid_from: new Date(formData.valid_from).toISOString(),
                expiry_date: new Date(formData.expiry_date).toISOString(),
                usage_limit: usageLimit,
                used_count: usedCount,
                is_active: formData.is_active,
            };

            if (updateCoupon) {
                await updateCoupon(selectedCouponForEdit.id, payload);
            }
            setSelectedCouponForEdit(null);
        } catch (err: any) {
            console.error("Failed to update coupon:", err);
            setErrorMsg(err.message || "Failed to update coupon. Check backend validations.");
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
                            <h3 className="text-lg font-bold text-white">Edit Coupon</h3>
                            <p className="text-xs text-[#8A99AD]">ID: #{selectedCouponForEdit.id}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setSelectedCouponForEdit(null)}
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
                    {/* Row 1: Coupon Code & Discount Type */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-[#8A99AD] font-medium">Coupon Code *</label>
                            <input
                                type="text"
                                name="code"
                                value={formData.code}
                                onChange={handleInputChange}
                                maxLength={50}
                                required
                                className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white font-mono uppercase focus:border-blue-500 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-[#8A99AD] font-medium">Discount Type *</label>
                            <select
                                name="discount_type"
                                value={formData.discount_type}
                                onChange={handleInputChange}
                                className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                            >
                                <option value="percentage">Percentage (%)</option>
                                <option value="flat">Flat Amount ($)</option>
                            </select>
                        </div>
                    </div>

                    {/* Row 2: Discount Value & Min Order Amount */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-[#8A99AD] font-medium">
                                Discount Value ({formData.discount_type === "percentage" ? "%" : "$"}) *
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                min="0.01"
                                max={formData.discount_type === "percentage" ? "100" : undefined}
                                name="discount_value"
                                value={formData.discount_value}
                                onChange={handleInputChange}
                                required
                                className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-[#8A99AD] font-medium">Min Order Amount ($)</label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                name="min_order_amount"
                                value={formData.min_order_amount}
                                onChange={handleInputChange}
                                className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                            />
                        </div>
                    </div>

                    {/* Row 3: Valid From & Expiry Date */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-[#8A99AD] font-medium">Valid From *</label>
                            <input
                                type="datetime-local"
                                name="valid_from"
                                value={formData.valid_from}
                                onChange={handleInputChange}
                                required
                                className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-[#8A99AD] font-medium">Expiry Date *</label>
                            <input
                                type="datetime-local"
                                name="expiry_date"
                                value={formData.expiry_date}
                                onChange={handleInputChange}
                                required
                                className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                            />
                        </div>
                    </div>

                    {/* Row 4: Usage Limit, Used Count & Is Active */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center pt-1">
                        <div>
                            <label className="mb-1 block text-[#8A99AD] font-medium">Usage Limit</label>
                            <input
                                type="number"
                                min="1"
                                name="usage_limit"
                                value={formData.usage_limit}
                                onChange={handleInputChange}
                                placeholder="Unlimited if blank"
                                className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-[#8A99AD] font-medium">Used Count</label>
                            <input
                                type="number"
                                min="0"
                                name="used_count"
                                value={formData.used_count}
                                onChange={handleInputChange}
                                className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                            />
                        </div>
                        <div className="flex items-center gap-2 pt-4">
                            <input
                                type="checkbox"
                                id="coupon_is_active_edit"
                                name="is_active"
                                checked={!!formData.is_active}
                                onChange={handleInputChange}
                                className="h-4 w-4 rounded border-[#2E3A47] bg-[#24303F] text-blue-600 focus:ring-0"
                            />
                            <label htmlFor="coupon_is_active_edit" className="text-white font-medium cursor-pointer">
                                Is Active
                            </label>
                        </div>
                    </div>

                    {/* Submit & Cancel Actions */}
                    <div className="mt-6 flex items-center justify-end gap-2.5 pt-4 border-t border-[#2E3A47]">
                        <button
                            type="button"
                            onClick={() => setSelectedCouponForEdit(null)}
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