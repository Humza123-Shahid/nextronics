"use client";

import React from "react";
import { X, Edit, RotateCcw } from "lucide-react";
import { useAdmin } from "../context/AdminContext";

export default function ViewReturnRequestModal() {
    const {
        selectedReturnRequestForView,
        setSelectedReturnRequestForView,
        setSelectedReturnRequestForEdit,
        orders,
        users,
    } = useAdmin();

    if (!selectedReturnRequestForView) return null;

    const req = selectedReturnRequestForView as any;

    // Resolve Order & User Email dynamically
    const orderId =
        req.order_id ?? (typeof req.order === "object" ? req.order?.id : req.order);
    const matchedOrder = orders.find((o) => String(o.id) === String(orderId));

    const userId =
        matchedOrder?.user_id ??
        (typeof matchedOrder?.user === "object" ? (matchedOrder.user as any)?.id : matchedOrder?.user);
    const matchedUser = users.find((u) => String(u.id) === String(userId));

    const resolvedOrderNumber =
        matchedOrder?.order_number ||
        req.order_number_display ||
        (orderId ? `Order #${orderId}` : "N/A");

    const resolvedUserEmail =
        matchedUser?.email ||
        req.user_email_display ||
        (matchedOrder as any)?.user_email ||
        (matchedOrder as any)?.email ||
        "Guest / N/A";

    const statusLabelMap: Record<string, string> = {
        requested: "Requested",
        approved: "Approved",
        received: "Item Received",
        refunded: "Refunded",
        rejected: "Rejected",
    };

    const statusBadge =
        req.status === "refunded"
            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
            : req.status === "approved" || req.status === "received"
                ? "bg-blue-500/10 text-blue-400 border-blue-500/20"
                : req.status === "requested"
                    ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                    : "bg-rose-500/10 text-rose-400 border-rose-500/20";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="relative w-full max-w-2xl rounded-2xl border border-[#2E3A47] bg-[#1C2434] p-4 sm:p-8 shadow-2xl overflow-y-auto max-h-[90vh]">
                {/* Header */}
                <div className="flex items-start justify-between pb-4 border-b border-[#2E3A47] gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                            <RotateCcw className="h-5 w-5" />
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white break-words max-w-full">
                                    Return Request #{req.id}
                                </h3>
                                <span
                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium border uppercase ${statusBadge}`}
                                >
                                    {statusLabelMap[req.status] || req.status}
                                </span>
                            </div>

                            <p className="text-xs text-[#8A99AD] font-mono truncate max-w-full">
                                Order: {resolvedOrderNumber} <span className="opacity-40">|</span> {resolvedUserEmail}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => setSelectedReturnRequestForView(null)}
                        className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg text-[#8A99AD] hover:bg-[#24303F] hover:text-white transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="mt-5 space-y-5">
                    {/* Key Metrics */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                        <div className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-3">
                            <span className="text-[10px] sm:text-[11px] text-[#8A99AD] block uppercase font-medium">
                                Refund Amount
                            </span>
                            <span className="text-base sm:text-xl font-bold text-emerald-400 mt-0.5 block truncate">
                                ${Number(req.refund_amount || 0).toFixed(2)}
                            </span>
                        </div>

                        <div className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-3">
                            <span className="text-[10px] sm:text-[11px] text-[#8A99AD] block uppercase font-medium">
                                Order Number
                            </span>
                            <span className="text-base sm:text-lg font-bold text-white mt-0.5 block truncate font-mono">
                                {resolvedOrderNumber}
                            </span>
                        </div>

                        <div className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-3">
                            <span className="text-[10px] sm:text-[11px] text-[#8A99AD] block uppercase font-medium">
                                Order Grand Total
                            </span>
                            <span className="text-base sm:text-xl font-bold text-slate-300 mt-0.5 block truncate">
                                {matchedOrder ? `$${Number(matchedOrder.grand_total || 0).toFixed(2)}` : "—"}
                            </span>
                        </div>
                    </div>

                    {/* Relational & Timestamp Details */}
                    <div className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-3.5 sm:p-4 space-y-3 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-b border-[#2E3A47]/60 pb-3">
                            <div className="min-w-0">
                                <span className="text-[#8A99AD] block mb-0.5 text-[11px]">Customer Email</span>
                                <span className="text-white font-medium truncate block">
                                    {resolvedUserEmail}
                                </span>
                            </div>
                            <div className="min-w-0">
                                <span className="text-[#8A99AD] block mb-0.5 text-[11px]">Created At</span>
                                <span className="text-white font-medium truncate block">
                                    {req.created_at ? new Date(req.created_at).toLocaleString() : "N/A"}
                                </span>
                            </div>
                            <div className="min-w-0">
                                <span className="text-[#8A99AD] block mb-0.5 text-[11px]">Last Updated</span>
                                <span className="text-white font-medium truncate block">
                                    {req.updated_at ? new Date(req.updated_at).toLocaleString() : "N/A"}
                                </span>
                            </div>
                        </div>

                        {/* Reason & Details */}
                        <div className="space-y-3 pt-1">
                            <div>
                                <span className="text-[#8A99AD] font-semibold uppercase block mb-0.5 text-[10px] tracking-wider">
                                    Reason
                                </span>
                                <p className="text-white font-medium leading-relaxed break-words">
                                    {req.reason}
                                </p>
                            </div>

                            <div>
                                <span className="text-[#8A99AD] font-semibold uppercase block mb-0.5 text-[10px] tracking-wider">
                                    Details
                                </span>
                                <p className="text-[#DEE4EE] leading-relaxed break-words whitespace-pre-wrap">
                                    {req.details || "No additional details provided."}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer Actions */}
                <div className="mt-5 flex items-center justify-end gap-2.5 pt-4 border-t border-[#2E3A47]">
                    <button
                        type="button"
                        onClick={() => setSelectedReturnRequestForView(null)}
                        className="flex-1 sm:flex-none rounded-lg border border-[#2E3A47] bg-[#24303F] px-4 py-2.5 text-xs font-semibold text-[#DEE4EE] hover:bg-[#333A48] transition-colors"
                    >
                        Close
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            const r = selectedReturnRequestForView;
                            setSelectedReturnRequestForView(null);
                            setSelectedReturnRequestForEdit(r);
                        }}
                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md hover:bg-blue-700 transition-colors"
                    >
                        <Edit className="h-4 w-4" />
                        <span>Edit Return Request</span>
                    </button>
                </div>
            </div>
        </div>
    );
}