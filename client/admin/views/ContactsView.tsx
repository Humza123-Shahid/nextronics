"use client";

import React, { useState } from "react";
import { Search, Trash2, Edit, Eye, List, Grid, Mail } from "lucide-react";
import Breadcrumb from "../components/Breadcrumb";
import EditContactModal from "../components/EditContactModal";
import ViewContactModal from "../components/ViewContactModal";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal";
import { useAdmin } from "../context/AdminContext";
import { Contact } from "../types";

export default function ContactsView() {
    const {
        contacts,
        deleteContact,
        setSelectedContactForView,
        setSelectedContactForEdit,
    } = useAdmin();

    const [search, setSearch] = useState("");
    const [selectedStatus, setSelectedStatus] = useState("All");
    const [viewMode, setViewMode] = useState<"table" | "grid">("table");
    const [contactToDelete, setContactToDelete] = useState<Contact | null>(null);

    const filteredContacts = contacts.filter((c: Contact) => {
        const matchesStatus = selectedStatus === "All" || c.status === selectedStatus;
        const matchesSearch =
            c.name?.toLowerCase().includes(search.toLowerCase()) ||
            c.email?.toLowerCase().includes(search.toLowerCase()) ||
            c.subject?.toLowerCase().includes(search.toLowerCase()) ||
            c.message?.toLowerCase().includes(search.toLowerCase());
        return matchesStatus && matchesSearch;
    });

    const getStatusBadge = (status: string) => {
        switch (status) {
            case "new":
                return "bg-blue-500/10 text-blue-400 border-blue-500/20";
            case "read":
                return "bg-amber-500/10 text-amber-400 border-amber-500/20";
            case "replied":
                return "bg-purple-500/10 text-purple-400 border-purple-500/20";
            case "resolved":
                return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
            default:
                return "bg-slate-500/10 text-slate-400 border-slate-500/20";
        }
    };

    return (
        <div className="mx-auto max-w-7xl">
            <Breadcrumb pageName="Contact Messages" />

            {/* Filter and Actions Bar */}
            <div className="mb-6 rounded-xl border border-[#2E3A47] bg-[#24303F] p-4 sm:p-6 shadow-md">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A99AD]" />
                        <input
                            type="text"
                            placeholder="Search by name, email, subject or message..."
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
                            <option value="new">New</option>
                            <option value="read">Read</option>
                            <option value="replied">Replied</option>
                            <option value="resolved">Resolved</option>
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
                                    <th className="py-4 px-4 sm:px-6">Sender</th>
                                    <th className="py-4 px-4 sm:px-6">Subject</th>
                                    <th className="py-4 px-4 sm:px-6">Message</th>
                                    <th className="py-4 px-4 sm:px-6">Status</th>
                                    <th className="py-4 px-4 sm:px-6">Date</th>
                                    <th className="py-4 px-4 sm:px-6 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#2E3A47]/60 text-sm">
                                {filteredContacts.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-12 text-center text-xs text-[#8A99AD]">
                                            No contact messages found.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredContacts.map((c: Contact) => (
                                        <tr key={c.id} className="hover:bg-[#1C2434]/60 transition-colors">
                                            <td className="py-4 px-4 sm:px-6">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-9 w-9 rounded-lg bg-[#1C2434] flex items-center justify-center text-blue-400 shrink-0 border border-[#2E3A47]">
                                                        <Mail className="h-4 w-4" />
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold text-white truncate text-xs sm:text-sm">
                                                            {c.name}
                                                        </p>
                                                        <p className="text-[11px] text-[#8A99AD]">{c.email}</p>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="py-4 px-4 sm:px-6 font-medium text-white text-xs sm:text-sm max-w-[200px] truncate">
                                                {c.subject}
                                            </td>

                                            <td className="py-4 px-4 sm:px-6 text-xs text-[#8A99AD] max-w-[240px] truncate">
                                                {c.message}
                                            </td>

                                            <td className="py-4 px-4 sm:px-6">
                                                <span
                                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border uppercase ${getStatusBadge(
                                                        c.status
                                                    )}`}
                                                >
                                                    {c.status}
                                                </span>
                                            </td>

                                            <td className="py-4 px-4 sm:px-6 text-xs text-[#8A99AD] whitespace-nowrap">
                                                {c.created_at
                                                    ? new Date(c.created_at).toLocaleDateString()
                                                    : "N/A"}
                                            </td>

                                            <td className="py-4 px-4 sm:px-6 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedContactForView(c)}
                                                        className="p-1.5 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-md transition-colors"
                                                        title="View details"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedContactForEdit(c)}
                                                        className="p-1.5 text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-md transition-colors"
                                                        title="Edit status & notes"
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setContactToDelete(c)}
                                                        className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-md transition-colors"
                                                        title="Delete contact"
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
                    {filteredContacts.map((c: Contact) => (
                        <div
                            key={c.id}
                            className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-4 shadow-md flex flex-col justify-between hover:border-blue-500/50 transition-all"
                        >
                            <div>
                                <div className="flex items-center justify-between text-xs text-[#8A99AD] mb-2">
                                    <span className="truncate max-w-[140px]">{c.email}</span>
                                    <span
                                        className={`uppercase text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStatusBadge(
                                            c.status
                                        )}`}
                                    >
                                        {c.status}
                                    </span>
                                </div>
                                <h4 className="font-semibold text-white text-sm line-clamp-1">
                                    {c.subject}
                                </h4>
                                <p className="text-[11px] text-blue-400 font-medium mt-0.5">
                                    By {c.name}
                                </p>
                                <p className="text-xs text-[#8A99AD] mt-2 line-clamp-3">
                                    {c.message}
                                </p>
                            </div>

                            <div className="mt-4 pt-3 border-t border-[#2E3A47] flex items-center justify-between">
                                <span className="text-[10px] text-[#8A99AD]">
                                    {c.created_at
                                        ? new Date(c.created_at).toLocaleDateString()
                                        : "N/A"}
                                </span>

                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedContactForView(c)}
                                        className="p-1.5 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-lg transition-colors"
                                    >
                                        <Eye className="h-4 w-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedContactForEdit(c)}
                                        className="p-1.5 text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-lg transition-colors"
                                    >
                                        <Edit className="h-4 w-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setContactToDelete(c)}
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

            <EditContactModal />
            <ViewContactModal />

            <ConfirmDeleteModal
                isOpen={contactToDelete !== null}
                onClose={() => setContactToDelete(null)}
                onConfirm={() => {
                    if (contactToDelete) {
                        deleteContact(contactToDelete.id);
                    }
                }}
                title="Delete Contact Message"
                itemName={contactToDelete?.subject || ""}
                itemType="Contact"
            />
        </div>
    );
}