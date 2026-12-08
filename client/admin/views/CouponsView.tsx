"use client";

import React, { useState } from "react";
import { Search, Plus, Trash2, Edit, Eye, List, Grid, Ticket } from "lucide-react";
import Breadcrumb from "../components/Breadcrumb";
import AddCouponModal from "../components/AddCouponModal";
import EditCouponModal from "../components/EditCouponModal";
import ViewCouponModal from "../components/ViewCouponModal";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal";
import { useAdmin } from "../context/AdminContext";
import { Coupon } from "../types";

export default function CouponsView() {
    const {
        coupons,
        deleteCoupon,
        setIsAddCouponModalOpen,
        setSelectedCouponForView,
        setSelectedCouponForEdit,
    } = useAdmin();

    const [search, setSearch] = useState("");
    const [selectedType, setSelectedType] = useState("All");
    const [selectedStatus, setSelectedStatus] = useState("All");
    const [viewMode, setViewMode] = useState<"table" | "grid">("table");
    const [couponToDelete, setCouponToDelete] = useState<Coupon | null>(null);

    const now = new Date();

    const filteredCoupons = coupons.filter((c: Coupon) => {
        const isExpired = new Date(c.expiry_date) < now;
        const matchesType = selectedType === "All" || c.discount_type === selectedType;

        let matchesStatus = true;
        if (selectedStatus === "active") {
            matchesStatus = c.is_active && !isExpired;
        } else if (selectedStatus === "inactive") {
            matchesStatus = !c.is_active;
        } else if (selectedStatus === "expired") {
            matchesStatus = isExpired;
        }

        const matchesSearch =
            c.code?.toLowerCase().includes(search.toLowerCase()) ||
            c.discount_type?.toLowerCase().includes(search.toLowerCase());

        return matchesType && matchesStatus && matchesSearch;
    });

    const formatShortDate = (dateStr?: string) => {
        if (!dateStr) return "N/A";
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        return d.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
        });
    };

    return (
        <div className="mx-auto max-w-7xl">
            <Breadcrumb pageName="Coupons Management" />

            {/* Filter and Actions Bar */}
            <div className="mb-6 rounded-xl border border-[#2E3A47] bg-[#24303F] p-4 sm:p-6 shadow-md">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A99AD]" />
                        <input
                            type="text"
                            placeholder="Search by coupon code..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full rounded-lg border border-[#2E3A47] bg-[#1C2434] py-2.5 pl-10 pr-4 text-xs sm:text-sm text-white placeholder-[#8A99AD] focus:border-blue-500 focus:outline-none"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        {/* Discount Type Select */}
                        <select
                            value={selectedType}
                            onChange={(e) => setSelectedType(e.target.value)}
                            className="rounded-lg border border-[#2E3A47] bg-[#1C2434] px-3 py-2 text-xs font-medium text-[#DEE4EE] focus:outline-none"
                        >
                            <option value="All">All Types</option>
                            <option value="percentage">Percentage</option>
                            <option value="flat">Flat Amount</option>
                        </select>

                        {/* Status Choice Select */}
                        <select
                            value={selectedStatus}
                            onChange={(e) => setSelectedStatus(e.target.value)}
                            className="rounded-lg border border-[#2E3A47] bg-[#1C2434] px-3 py-2 text-xs font-medium text-[#DEE4EE] focus:outline-none"
                        >
                            <option value="All">All Statuses</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                            <option value="expired">Expired</option>
                        </select>

                        <div className="flex items-center rounded-lg border border-[#2E3A47] bg-[#1C2434] p-1">
                            <button
                                type="button"
                                onClick={() => setViewMode("table")}
                                className={`p-1.5 rounded-md transition-colors ${viewMode === "table" ? "bg-[#333A48] text-white" : "text-[#8A99AD] hover:text-white"
                                    }`}
                                title="Table view"
                            >
                                <List className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode("grid")}
                                className={`p-1.5 rounded-md transition-colors ${viewMode === "grid" ? "bg-[#333A48] text-white" : "text-[#8A99AD] hover:text-white"
                                    }`}
                                title="Grid view"
                            >
                                <Grid className="h-4 w-4" />
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={() => setIsAddCouponModalOpen(true)}
                            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Add Coupon</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Main View */}
            {viewMode === "table" ? (
                <div className="rounded-xl border border-[#2E3A47] bg-[#24303F] shadow-md overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-[#2E3A47] bg-[#1C2434]/50 text-[11px] font-semibold uppercase tracking-wider text-[#8A99AD]">
                                    <th className="py-4 px-4 sm:px-6">Code</th>
                                    <th className="py-4 px-4 sm:px-6">Discount</th>
                                    <th className="py-4 px-4 sm:px-6">Min Order</th>
                                    <th className="py-4 px-4 sm:px-6">Usage</th>
                                    <th className="py-4 px-4 sm:px-6">Validity</th>
                                    <th className="py-4 px-4 sm:px-6">Status</th>
                                    <th className="py-4 px-4 sm:px-6 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#2E3A47]/60 text-sm">
                                {filteredCoupons.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-xs text-[#8A99AD]">
                                            No coupons found.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredCoupons.map((c: Coupon) => {
                                        const isExpired = new Date(c.expiry_date) < now;
                                        const statusBadge = !c.is_active
                                            ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                                            : isExpired
                                                ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                                                : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";

                                        const statusLabel = !c.is_active
                                            ? "Inactive"
                                            : isExpired
                                                ? "Expired"
                                                : "Active";

                                        return (
                                            <tr key={c.id} className="hover:bg-[#1C2434]/60 transition-colors">
                                                <td className="py-4 px-4 sm:px-6">
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-9 w-9 rounded-lg bg-[#1C2434] flex items-center justify-center text-blue-400 shrink-0 border border-[#2E3A47]">
                                                            <Ticket className="h-4 w-4" />
                                                        </div>
                                                        <div>
                                                            <p className="font-mono font-bold text-white text-xs sm:text-sm">
                                                                {c.code}
                                                            </p>
                                                            <p className="text-[11px] text-[#8A99AD] capitalize">
                                                                {c.discount_type}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="py-4 px-4 sm:px-6 font-bold text-emerald-400">
                                                    {c.discount_type === "percentage"
                                                        ? `${Number(c.discount_value)}%`
                                                        : `$${Number(c.discount_value).toFixed(2)}`}
                                                </td>

                                                <td className="py-4 px-4 sm:px-6 text-xs text-white">
                                                    ${Number(c.min_order_amount || 0).toFixed(2)}
                                                </td>

                                                <td className="py-4 px-4 sm:px-6 text-xs text-white">
                                                    {c.used_count} / {c.usage_limit !== null ? c.usage_limit : "∞"}
                                                </td>

                                                <td className="py-4 px-4 sm:px-6 text-xs text-[#8A99AD]">
                                                    <span className="block text-white">{formatShortDate(c.expiry_date)}</span>
                                                    <span className="text-[10px]">From {formatShortDate(c.valid_from)}</span>
                                                </td>

                                                <td className="py-4 px-4 sm:px-6">
                                                    <span
                                                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border uppercase ${statusBadge}`}
                                                    >
                                                        {statusLabel}
                                                    </span>
                                                </td>

                                                <td className="py-4 px-4 sm:px-6 text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedCouponForView(c)}
                                                            className="p-1.5 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-md transition-colors"
                                                            title="View details"
                                                        >
                                                            <Eye className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedCouponForEdit(c)}
                                                            className="p-1.5 text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-md transition-colors"
                                                            title="Edit coupon"
                                                        >
                                                            <Edit className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setCouponToDelete(c)}
                                                            className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-md transition-colors"
                                                            title="Delete coupon"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                /* Grid View */
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {filteredCoupons.map((c: Coupon) => {
                        const isExpired = new Date(c.expiry_date) < now;
                        const statusLabel = !c.is_active ? "Inactive" : isExpired ? "Expired" : "Active";
                        const statusColor = !c.is_active
                            ? "text-rose-400"
                            : isExpired
                                ? "text-amber-400"
                                : "text-emerald-400";

                        return (
                            <div
                                key={c.id}
                                className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-4 shadow-md flex flex-col justify-between hover:border-blue-500/50 transition-all"
                            >
                                <div>
                                    <div className="flex items-center justify-between text-xs text-[#8A99AD] font-mono mb-2">
                                        <span className="uppercase">{c.discount_type}</span>
                                        <span className={`uppercase text-[10px] font-bold ${statusColor}`}>
                                            {statusLabel}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2.5 my-2">
                                        <div className="h-9 w-9 rounded-lg bg-[#1C2434] flex items-center justify-center text-blue-400 border border-[#2E3A47]">
                                            <Ticket className="h-4 w-4" />
                                        </div>
                                        <h4 className="font-mono font-bold text-white text-base truncate">{c.code}</h4>
                                    </div>

                                    <p className="text-xs text-[#8A99AD] mt-2">
                                        Min order: <span className="text-white">${Number(c.min_order_amount || 0).toFixed(2)}</span>
                                    </p>
                                    <p className="text-[11px] text-[#8A99AD] mt-0.5">
                                        Expires: <span className="text-white">{formatShortDate(c.expiry_date)}</span>
                                    </p>
                                </div>

                                <div className="mt-4 pt-3 border-t border-[#2E3A47] flex items-center justify-between">
                                    <div>
                                        <span className="text-base font-bold text-emerald-400">
                                            {c.discount_type === "percentage"
                                                ? `${Number(c.discount_value)}% OFF`
                                                : `$${Number(c.discount_value).toFixed(2)} OFF`}
                                        </span>
                                        <span className="block text-[10px] text-[#8A99AD]">
                                            Used {c.used_count} / {c.usage_limit !== null ? c.usage_limit : "∞"}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => setSelectedCouponForView(c)}
                                            className="p-1.5 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-lg transition-colors"
                                        >
                                            <Eye className="h-4 w-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedCouponForEdit(c)}
                                            className="p-1.5 text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-lg transition-colors"
                                        >
                                            <Edit className="h-4 w-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setCouponToDelete(c)}
                                            className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition-colors"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <AddCouponModal />
            <EditCouponModal />
            <ViewCouponModal />

            <ConfirmDeleteModal
                isOpen={couponToDelete !== null}
                onClose={() => setCouponToDelete(null)}
                onConfirm={() => {
                    if (couponToDelete) {
                        deleteCoupon(couponToDelete.id);
                    }
                }}
                title="Delete Coupon"
                itemName={couponToDelete?.code || ""}
                itemType="Coupon"
            />
        </div>
    );
}