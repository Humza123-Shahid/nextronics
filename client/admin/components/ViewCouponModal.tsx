"use client";

import React from "react";
import { X, Edit, Ticket } from "lucide-react";
import { useAdmin } from "../context/AdminContext";

export default function ViewCouponModal() {
    const {
        selectedCouponForView,
        setSelectedCouponForView,
        setSelectedCouponForEdit,
    } = useAdmin();

    if (!selectedCouponForView) return null;

    const coupon = selectedCouponForView;
    const now = new Date();
    const isExpired = new Date(coupon.expiry_date) < now;

    const statusBadge = !coupon.is_active
        ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
        : isExpired
            ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
            : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";

    const statusLabel = !coupon.is_active
        ? "Inactive"
        : isExpired
            ? "Expired"
            : "Active";

    const formatDateTime = (dateStr?: string) => {
        if (!dateStr) return "N/A";
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        return d.toLocaleString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const formattedDiscount =
        coupon.discount_type === "percentage"
            ? `${Number(coupon.discount_value)}%`
            : `$${Number(coupon.discount_value).toFixed(2)}`;

    const usagePercentage =
        coupon.usage_limit && coupon.usage_limit > 0
            ? Math.min(100, Math.round((coupon.used_count / coupon.usage_limit) * 100))
            : null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="relative w-full max-w-2xl rounded-2xl border border-[#2E3A47] bg-[#1C2434] p-4 sm:p-8 shadow-2xl overflow-y-auto max-h-[90vh]">
                {/* Header */}
                <div className="flex items-start justify-between pb-4 border-b border-[#2E3A47] gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                            <Ticket className="h-5 w-5" />
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white font-mono break-words">
                                    {coupon.code}
                                </h3>
                                <span
                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium border uppercase ${statusBadge}`}
                                >
                                    {statusLabel}
                                </span>
                            </div>

                            <p className="text-xs text-[#8A99AD] font-mono">
                                Coupon ID: #{coupon.id} <span className="opacity-40">|</span> Type:{" "}
                                <span className="uppercase">{coupon.discount_type}</span>
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => setSelectedCouponForView(null)}
                        className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg text-[#8A99AD] hover:bg-[#24303F] hover:text-white transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="mt-5 space-y-5">
                    {/* Key Metrics */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                        <div className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-3">
                            <span className="text-[10px] sm:text-[11px] text-[#8A99AD] block uppercase font-medium">
                                Discount
                            </span>
                            <span className="text-base sm:text-xl font-bold text-emerald-400 mt-0.5 block truncate">
                                {formattedDiscount}
                            </span>
                        </div>

                        <div className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-3">
                            <span className="text-[10px] sm:text-[11px] text-[#8A99AD] block uppercase font-medium">
                                Min Order
                            </span>
                            <span className="text-base sm:text-xl font-bold text-white mt-0.5 block truncate">
                                ${Number(coupon.min_order_amount || 0).toFixed(2)}
                            </span>
                        </div>

                        <div className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-3">
                            <span className="text-[10px] sm:text-[11px] text-[#8A99AD] block uppercase font-medium">
                                Used Count
                            </span>
                            <span className="text-base sm:text-xl font-bold text-white mt-0.5 block truncate">
                                {coupon.used_count} <span className="text-xs font-normal text-[#8A99AD]">uses</span>
                            </span>
                        </div>

                        <div className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-3">
                            <span className="text-[10px] sm:text-[11px] text-[#8A99AD] block uppercase font-medium">
                                Usage Limit
                            </span>
                            <span className="text-base sm:text-xl font-bold text-slate-300 mt-0.5 block truncate">
                                {coupon.usage_limit !== null ? coupon.usage_limit : "Unlimited"}
                            </span>
                        </div>
                    </div>

                    {/* Extended Schedule & Usage Details */}
                    <div className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-3.5 sm:p-4 space-y-3 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="min-w-0">
                                <span className="text-[#8A99AD] block mb-0.5 text-[11px]">Valid From</span>
                                <span className="text-white font-medium block">
                                    {formatDateTime(coupon.valid_from)}
                                </span>
                            </div>
                            <div className="min-w-0">
                                <span className="text-[#8A99AD] block mb-0.5 text-[11px]">Expiry Date</span>
                                <span
                                    className={`font-medium block ${isExpired ? "text-rose-400" : "text-white"
                                        }`}
                                >
                                    {formatDateTime(coupon.expiry_date)}
                                </span>
                            </div>
                            <div className="min-w-0">
                                <span className="text-[#8A99AD] block mb-0.5 text-[11px]">Is Active</span>
                                <span
                                    className={
                                        coupon.is_active
                                            ? "text-emerald-400 font-semibold"
                                            : "text-rose-400 font-semibold"
                                    }
                                >
                                    {coupon.is_active ? "Yes" : "No"}
                                </span>
                            </div>
                        </div>

                        {usagePercentage !== null && (
                            <div className="pt-2 border-t border-[#2E3A47]/60">
                                <div className="flex justify-between text-[11px] text-[#8A99AD] mb-1">
                                    <span>Redemption Progress</span>
                                    <span>
                                        {coupon.used_count} / {coupon.usage_limit} ({usagePercentage}%)
                                    </span>
                                </div>
                                <div className="w-full h-2 rounded-full bg-[#1C2434] overflow-hidden">
                                    <div
                                        className="h-full bg-blue-500 rounded-full transition-all"
                                        style={{ width: `${usagePercentage}%` }}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer Actions */}
                <div className="mt-5 flex items-center justify-end gap-2.5 pt-4 border-t border-[#2E3A47]">
                    <button
                        type="button"
                        onClick={() => setSelectedCouponForView(null)}
                        className="flex-1 sm:flex-none rounded-lg border border-[#2E3A47] bg-[#24303F] px-4 py-2.5 text-xs font-semibold text-[#DEE4EE] hover:bg-[#333A48] transition-colors"
                    >
                        Close
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            const c = selectedCouponForView;
                            setSelectedCouponForView(null);
                            setSelectedCouponForEdit(c);
                        }}
                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md hover:bg-blue-700 transition-colors"
                    >
                        <Edit className="h-4 w-4" />
                        <span>Edit Coupon</span>
                    </button>
                </div>
            </div>
        </div>
    );
}