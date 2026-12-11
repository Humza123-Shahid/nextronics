"use client";

import React, { useState, useMemo } from "react";
import { X, Plus, RotateCcw } from "lucide-react";
import { useAdmin } from "../context/AdminContext";

export default function AddReturnRequestModal() {
    const {
        isAddReturnRequestModalOpen,
        setIsAddReturnRequestModalOpen,
        orders,
        users,
        returnRequests,
        addReturnRequest,
    } = useAdmin();

    const [formData, setFormData] = useState({
        order: "",
        reason: "",
        details: "",
        status: "requested",
        refund_amount: "",
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // Filter out orders that already have a ReturnRequest (OneToOneField constraint)
    const availableOrders = useMemo(() => {
        const usedOrderIds = new Set(
            returnRequests.map((r) =>
                String(r.order_id ?? (typeof r.order === "object" ? (r.order as any)?.id : r.order))
            )
        );

        return orders
            .filter((o) => !usedOrderIds.has(String(o.id)))
            .map((o: any) => {
                const userId = o.user_id ?? (typeof o.user === "object" ? o.user?.id : o.user);
                const matchedUser = users.find((u) => String(u.id) === String(userId));
                const userEmail = matchedUser?.email || o.user_email || o.email || "Guest / N/A";
                return {
                    ...o,
                    resolvedEmail: userEmail,
                };
            });
    }, [orders, users, returnRequests]);

    if (!isAddReturnRequestModalOpen) return null;

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;

        // Auto-fill refund_amount with order's grand_total when an order is chosen (editable)
        if (name === "order") {
            const selectedOrder = availableOrders.find((o) => String(o.id) === String(value));
            setFormData((prev) => ({
                ...prev,
                order: value,
                refund_amount:
                    selectedOrder && !prev.refund_amount
                        ? String(selectedOrder.grand_total ?? "")
                        : prev.refund_amount,
            }));
            return;
        }

        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setErrorMsg(null);

        try {
            if (!formData.order) {
                throw new Error("Please select an order.");
            }

            await addReturnRequest({
                order: Number(formData.order), // Stores Order ID
                reason: formData.reason,
                details: formData.details,
                status: formData.status,
                refund_amount: Number(formData.refund_amount),
            });

            setFormData({
                order: "",
                reason: "",
                details: "",
                status: "requested",
                refund_amount: "",
            });
            setIsAddReturnRequestModalOpen(false);
        } catch (err: any) {
            console.error("Add Return Request Error:", err);
            setErrorMsg(err.message || "Failed to create return request. Check backend validations.");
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
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                            <RotateCcw className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">Add Return Request</h3>
                            <p className="text-xs text-[#8A99AD]">Create a new customer return and refund record</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsAddReturnRequestModalOpen(false)}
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
                    {/* Order OneToOne Selector */}
                    <div>
                        <label className="mb-1 block text-[#8A99AD] font-medium">
                            Order (Order Number &amp; User Email) *
                        </label>
                        <select
                            name="order"
                            value={formData.order}
                            onChange={handleInputChange}
                            required
                            className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                        >
                            <option value="">Select an eligible Order</option>
                            {availableOrders.map((o) => (
                                <option key={o.id} value={o.id}>
                                    {o.order_number} — {o.resolvedEmail} (${Number(o.grand_total || 0).toFixed(2)})
                                </option>
                            ))}
                        </select>
                        {availableOrders.length === 0 && (
                            <p className="mt-1 text-[11px] text-amber-400">
                                All existing orders already have an associated return request.
                            </p>
                        )}
                    </div>

                    {/* Reason */}
                    <div>
                        <label className="mb-1 block text-[#8A99AD] font-medium">Reason *</label>
                        <input
                            type="text"
                            name="reason"
                            maxLength={120}
                            value={formData.reason}
                            onChange={handleInputChange}
                            placeholder="e.g., Damaged item, Wrong model delivered, Defective hardware"
                            required
                            className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                        />
                    </div>

                    {/* Status & Refund Amount */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-[#8A99AD] font-medium">Status *</label>
                            <select
                                name="status"
                                value={formData.status}
                                onChange={handleInputChange}
                                className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                            >
                                <option value="requested">Requested</option>
                                <option value="approved">Approved</option>
                                <option value="received">Item Received</option>
                                <option value="refunded">Refunded</option>
                                <option value="rejected">Rejected</option>
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-[#8A99AD] font-medium">Refund Amount ($) *</label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                name="refund_amount"
                                value={formData.refund_amount}
                                onChange={handleInputChange}
                                placeholder="0.00"
                                required
                                className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                            />
                        </div>
                    </div>

                    {/* Details */}
                    <div>
                        <label className="mb-1 block text-[#8A99AD] font-medium">Details</label>
                        <textarea
                            name="details"
                            rows={4}
                            value={formData.details}
                            onChange={handleInputChange}
                            placeholder="Additional explanation, condition notes, or inspection remarks..."
                            className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                        />
                    </div>

                    {/* Actions */}
                    <div className="mt-6 flex items-center justify-end gap-2.5 pt-4 border-t border-[#2E3A47]">
                        <button
                            type="button"
                            onClick={() => setIsAddReturnRequestModalOpen(false)}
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
                            <span>{isSubmitting ? "Creating..." : "Create Return Request"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}