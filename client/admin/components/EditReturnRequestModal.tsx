"use client";

import React, { useState, useEffect, useMemo } from "react";
import { X, Save, Edit3 } from "lucide-react";
import { useAdmin } from "../context/AdminContext";

export default function EditReturnRequestModal() {
    const {
        selectedReturnRequestForEdit,
        setSelectedReturnRequestForEdit,
        orders,
        users,
        returnRequests,
        updateReturnRequest,
    } = useAdmin();

    const [formData, setFormData] = useState<any>({
        order: "",
        reason: "",
        details: "",
        status: "requested",
        refund_amount: "",
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    useEffect(() => {
        if (selectedReturnRequestForEdit) {
            const req = selectedReturnRequestForEdit as any;
            const orderId =
                req.order_id ??
                (typeof req.order === "object" ? req.order?.id : req.order) ??
                "";

            setFormData({
                order: String(orderId),
                reason: req.reason || "",
                details: req.details || "",
                status: req.status || "requested",
                refund_amount: req.refund_amount ?? "",
            });
            setErrorMsg(null);
        }
    }, [selectedReturnRequestForEdit]);

    // Include current order + orders without an existing return request (OneToOneField)
    const selectableOrders = useMemo(() => {
        if (!selectedReturnRequestForEdit) return [];

        const currentOrderId = String(
            selectedReturnRequestForEdit.order_id ??
            (typeof selectedReturnRequestForEdit.order === "object"
                ? (selectedReturnRequestForEdit.order as any)?.id
                : selectedReturnRequestForEdit.order)
        );

        const usedOrderIds = new Set(
            returnRequests
                .filter((r) => String(r.id) !== String(selectedReturnRequestForEdit.id))
                .map((r) =>
                    String(r.order_id ?? (typeof r.order === "object" ? (r.order as any)?.id : r.order))
                )
        );

        return orders
            .filter((o) => String(o.id) === currentOrderId || !usedOrderIds.has(String(o.id)))
            .map((o: any) => {
                const userId = o.user_id ?? (typeof o.user === "object" ? o.user?.id : o.user);
                const matchedUser = users.find((u) => String(u.id) === String(userId));
                const userEmail = matchedUser?.email || o.user_email || o.email || "Guest / N/A";
                return {
                    ...o,
                    resolvedEmail: userEmail,
                };
            });
    }, [selectedReturnRequestForEdit, orders, users, returnRequests]);

    if (!selectedReturnRequestForEdit) return null;

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;
        setFormData((prev: any) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setErrorMsg(null);

        try {
            await updateReturnRequest(selectedReturnRequestForEdit.id, {
                order: Number(formData.order), // Sends Order ID
                reason: formData.reason,
                details: formData.details,
                status: formData.status,
                refund_amount: Number(formData.refund_amount),
            });
            setSelectedReturnRequestForEdit(null);
        } catch (err: any) {
            console.error("Failed to update return request:", err);
            setErrorMsg(err.message || "Failed to update return request.");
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
                            <h3 className="text-lg font-bold text-white">Edit Return Request</h3>
                            <p className="text-xs text-[#8A99AD]">ID: #{selectedReturnRequestForEdit.id}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setSelectedReturnRequestForEdit(null)}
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
                            value={formData.order || ""}
                            onChange={handleInputChange}
                            required
                            className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                        >
                            <option value="">Select Order</option>
                            {selectableOrders.map((o) => (
                                <option key={o.id} value={o.id}>
                                    {o.order_number} — {o.resolvedEmail} (${Number(o.grand_total || 0).toFixed(2)})
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Reason */}
                    <div>
                        <label className="mb-1 block text-[#8A99AD] font-medium">Reason *</label>
                        <input
                            type="text"
                            name="reason"
                            maxLength={120}
                            value={formData.reason || ""}
                            onChange={handleInputChange}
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
                                value={formData.status || "requested"}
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
                                value={formData.refund_amount ?? ""}
                                onChange={handleInputChange}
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
                            value={formData.details || ""}
                            onChange={handleInputChange}
                            className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                        />
                    </div>

                    {/* Submit & Cancel Actions */}
                    <div className="mt-6 flex items-center justify-end gap-2.5 pt-4 border-t border-[#2E3A47]">
                        <button
                            type="button"
                            onClick={() => setSelectedReturnRequestForEdit(null)}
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