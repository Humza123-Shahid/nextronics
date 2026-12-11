"use client";

import React, { useState } from "react";
import { Search, Plus, Trash2, Edit, Eye, List, Grid } from "lucide-react";
import Breadcrumb from "../components/Breadcrumb";
import AddReturnRequestModal from "../components/AddReturnRequestModal";
import EditReturnRequestModal from "../components/EditReturnRequestModal";
import ViewReturnRequestModal from "../components/ViewReturnRequestModal";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal";
import { useAdmin } from "../context/AdminContext";

const STATUS_LABELS: Record<string, string> = {
    requested: "Requested",
    approved: "Approved",
    received: "Item Received",
    refunded: "Refunded",
    rejected: "Rejected",
};

export default function ReturnRequestsView() {
    const {
        returnRequests,
        deleteReturnRequest,
        setIsAddReturnRequestModalOpen,
        setSelectedReturnRequestForView,
        setSelectedReturnRequestForEdit,
    } = useAdmin();

    const [search, setSearch] = useState("");
    const [selectedStatus, setSelectedStatus] = useState("All");
    const [viewMode, setViewMode] = useState<"table" | "grid">("table");
    const [requestToDelete, setRequestToDelete] = useState<any | null>(null);

    const filteredRequests = returnRequests.filter((r: any) => {
        const matchesStatus = selectedStatus === "All" || r.status === selectedStatus;
        const q = search.toLowerCase();
        const matchesSearch =
            r.order_number_display?.toLowerCase().includes(q) ||
            r.user_email_display?.toLowerCase().includes(q) ||
            r.reason?.toLowerCase().includes(q) ||
            r.details?.toLowerCase().includes(q);
        return matchesStatus && matchesSearch;
    });

    const getStatusBadge = (status: string) => {
        switch (status) {
            case "refunded":
                return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
            case "approved":
            case "received":
                return "bg-blue-500/10 text-blue-400 border-blue-500/20";
            case "requested":
                return "bg-amber-500/10 text-amber-400 border-amber-500/20";
            default:
                return "bg-rose-500/10 text-rose-400 border-rose-500/20";
        }
    };

    return (
        <div className="mx-auto max-w-7xl">
            <Breadcrumb pageName="Return Requests Management" />

            {/* Filter and Actions Bar */}
            <div className="mb-6 rounded-xl border border-[#2E3A47] bg-[#24303F] p-4 sm:p-6 shadow-md">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A99AD]" />
                        <input
                            type="text"
                            placeholder="Search by order number, email, or reason..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full rounded-lg border border-[#2E3A47] bg-[#1C2434] py-2.5 pl-10 pr-4 text-xs sm:text-sm text-white placeholder-[#8A99AD] focus:border-blue-500 focus:outline-none"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        {/* Status Choice Select */}
                        <select
                            value={selectedStatus}
                            onChange={(e) => setSelectedStatus(e.target.value)}
                            className="rounded-lg border border-[#2E3A47] bg-[#1C2434] px-3 py-2 text-xs font-medium text-[#DEE4EE] focus:outline-none"
                        >
                            <option value="All">All Statuses</option>
                            <option value="requested">Requested</option>
                            <option value="approved">Approved</option>
                            <option value="received">Item Received</option>
                            <option value="refunded">Refunded</option>
                            <option value="rejected">Rejected</option>
                        </select>

                        <div className="flex items-center rounded-lg border border-[#2E3A47] bg-[#1C2434] p-1">
                            <button
                                type="button"
                                onClick={() => setViewMode("table")}
                                className={`p-1.5 rounded-md transition-colors ${viewMode === "table"
                                        ? "bg-[#333A48] text-white"
                                        : "text-[#8A99AD] hover:text-white"
                                    }`}
                                title="Table view"
                            >
                                <List className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode("grid")}
                                className={`p-1.5 rounded-md transition-colors ${viewMode === "grid"
                                        ? "bg-[#333A48] text-white"
                                        : "text-[#8A99AD] hover:text-white"
                                    }`}
                                title="Grid view"
                            >
                                <Grid className="h-4 w-4" />
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={() => setIsAddReturnRequestModalOpen(true)}
                            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Add Return Request</span>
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
                                    <th className="py-4 px-4 sm:px-6">Order &amp; Customer</th>
                                    <th className="py-4 px-4 sm:px-6">Reason</th>
                                    <th className="py-4 px-4 sm:px-6">Refund Amount</th>
                                    <th className="py-4 px-4 sm:px-6">Status</th>
                                    <th className="py-4 px-4 sm:px-6">Created</th>
                                    <th className="py-4 px-4 sm:px-6 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#2E3A47]/60 text-sm">
                                {filteredRequests.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-12 text-center text-xs text-[#8A99AD]">
                                            No return requests found.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredRequests.map((r: any) => (
                                        <tr key={r.id} className="hover:bg-[#1C2434]/60 transition-colors">
                                            <td className="py-4 px-4 sm:px-6">
                                                <div>
                                                    <p className="font-mono font-semibold text-white text-xs sm:text-sm">
                                                        {r.order_number_display || `Order #${r.order}`}
                                                    </p>
                                                    <p className="text-[11px] text-[#8A99AD]">
                                                        {r.user_email_display || "Guest / N/A"}
                                                    </p>
                                                </div>
                                            </td>

                                            <td className="py-4 px-4 sm:px-6 max-w-xs">
                                                <p className="font-medium text-white text-xs truncate">{r.reason}</p>
                                                {r.details && (
                                                    <p className="text-[11px] text-[#8A99AD] truncate mt-0.5">
                                                        {r.details}
                                                    </p>
                                                )}
                                            </td>

                                            <td className="py-4 px-4 sm:px-6 font-bold text-white">
                                                ${Number(r.refund_amount || 0).toFixed(2)}
                                            </td>

                                            <td className="py-4 px-4 sm:px-6">
                                                <span
                                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border uppercase ${getStatusBadge(
                                                        r.status
                                                    )}`}
                                                >
                                                    {STATUS_LABELS[r.status] || r.status}
                                                </span>
                                            </td>

                                            <td className="py-4 px-4 sm:px-6 text-xs text-[#8A99AD]">
                                                {r.created_at ? new Date(r.created_at).toLocaleDateString() : "—"}
                                            </td>

                                            <td className="py-4 px-4 sm:px-6 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedReturnRequestForView(r)}
                                                        className="p-1.5 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-md transition-colors"
                                                        title="View details"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedReturnRequestForEdit(r)}
                                                        className="p-1.5 text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-md transition-colors"
                                                        title="Edit return request"
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setRequestToDelete(r)}
                                                        className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-md transition-colors"
                                                        title="Delete return request"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                /* Grid View */
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {filteredRequests.map((r: any) => (
                        <div
                            key={r.id}
                            className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-4 shadow-md flex flex-col justify-between hover:border-blue-500/50 transition-all"
                        >
                            <div>
                                <div className="flex items-center justify-between text-xs text-[#8A99AD] font-mono mb-2">
                                    <span>{r.order_number_display || `Order #${r.order}`}</span>
                                    <span
                                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold border uppercase ${getStatusBadge(
                                            r.status
                                        )}`}
                                    >
                                        {STATUS_LABELS[r.status] || r.status}
                                    </span>
                                </div>
                                <p className="text-[11px] text-[#8A99AD] truncate mb-2">
                                    {r.user_email_display || "Guest / N/A"}
                                </p>
                                <h4 className="font-semibold text-white text-sm line-clamp-1">{r.reason}</h4>
                                <p className="text-xs text-[#8A99AD] mt-1 line-clamp-2">
                                    {r.details || "No additional details."}
                                </p>
                            </div>

                            <div className="mt-4 pt-3 border-t border-[#2E3A47] flex items-center justify-between">
                                <div>
                                    <span className="text-base font-bold text-white">
                                        ${Number(r.refund_amount || 0).toFixed(2)}
                                    </span>
                                    <span className="block text-[10px] text-[#8A99AD]">
                                        {r.created_at ? new Date(r.created_at).toLocaleDateString() : "—"}
                                    </span>
                                </div>

                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedReturnRequestForView(r)}
                                        className="p-1.5 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-lg transition-colors"
                                    >
                                        <Eye className="h-4 w-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedReturnRequestForEdit(r)}
                                        className="p-1.5 text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-lg transition-colors"
                                    >
                                        <Edit className="h-4 w-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setRequestToDelete(r)}
                                        className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition-colors"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <AddReturnRequestModal />
            <EditReturnRequestModal />
            <ViewReturnRequestModal />

            <ConfirmDeleteModal
                isOpen={requestToDelete !== null}
                onClose={() => setRequestToDelete(null)}
                onConfirm={() => {
                    if (requestToDelete) {
                        deleteReturnRequest(requestToDelete.id);
                    }
                }}
                title="Delete Return Request"
                itemName={
                    requestToDelete
                        ? `${requestToDelete.order_number_display || `Order #${requestToDelete.order}`} (${requestToDelete.reason})`
                        : ""
                }
                itemType="Return Request"
            />
        </div>
    );
}