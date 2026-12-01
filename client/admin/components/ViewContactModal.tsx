"use client";

import React from "react";
import { X, Edit, Mail, Clock } from "lucide-react";
import { useAdmin } from "../context/AdminContext";

export default function ViewContactModal() {
    const {
        selectedContactForView,
        setSelectedContactForView,
        setSelectedContactForEdit,
    } = useAdmin();

    if (!selectedContactForView) return null;

    const contact = selectedContactForView;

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

    const formatDate = (dateString?: string) => {
        if (!dateString) return "N/A";
        return new Date(dateString).toLocaleString();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="relative w-full max-w-2xl rounded-2xl border border-[#2E3A47] bg-[#1C2434] p-4 sm:p-8 shadow-2xl overflow-y-auto max-h-[90vh]">
                {/* Header */}
                <div className="flex items-start justify-between pb-4 border-b border-[#2E3A47] gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                            <Mail className="h-5 w-5" />
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white break-words max-w-full">
                                    {contact.subject}
                                </h3>
                                <span
                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium border uppercase shrink-0 ${getStatusBadge(
                                        contact.status
                                    )}`}
                                >
                                    {contact.status}
                                </span>
                            </div>

                            <p className="text-xs text-[#8A99AD] truncate max-w-full">
                                From: <span className="text-white font-medium">{contact.name}</span>{" "}
                                <span className="opacity-40">|</span> {contact.email}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => setSelectedContactForView(null)}
                        className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg text-[#8A99AD] hover:bg-[#24303F] hover:text-white transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="mt-5 space-y-5">
                    {/* Timestamps & Metadata */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-3 flex items-center gap-3">
                            <Clock className="h-4 w-4 text-[#8A99AD] shrink-0" />
                            <div className="min-w-0">
                                <span className="text-[10px] text-[#8A99AD] block uppercase font-medium">
                                    Received At
                                </span>
                                <span className="text-xs font-semibold text-white truncate block">
                                    {formatDate(contact.created_at)}
                                </span>
                            </div>
                        </div>

                        <div className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-3 flex items-center gap-3">
                            <Clock className="h-4 w-4 text-[#8A99AD] shrink-0" />
                            <div className="min-w-0">
                                <span className="text-[10px] text-[#8A99AD] block uppercase font-medium">
                                    Last Updated
                                </span>
                                <span className="text-xs font-semibold text-white truncate block">
                                    {formatDate(contact.updated_at)}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Message & Admin Notes */}
                    <div className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-3.5 sm:p-4 space-y-4 text-xs">
                        <div>
                            <span className="text-[#8A99AD] font-semibold uppercase block mb-1 text-[10px] tracking-wider">
                                Message Content
                            </span>
                            <p className="text-[#DEE4EE] leading-relaxed whitespace-pre-wrap break-words rounded-lg border border-[#2E3A47] bg-[#1C2434] p-3">
                                {contact.message}
                            </p>
                        </div>

                        <div>
                            <span className="text-[#8A99AD] font-semibold uppercase block mb-1 text-[10px] tracking-wider">
                                Admin Notes
                            </span>
                            <p className="text-[#DEE4EE] leading-relaxed whitespace-pre-wrap break-words rounded-lg border border-[#2E3A47] bg-[#1C2434] p-3">
                                {contact.admin_notes || "No internal admin notes recorded yet."}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Footer Actions */}
                <div className="mt-5 flex items-center justify-end gap-2.5 pt-4 border-t border-[#2E3A47]">
                    <button
                        type="button"
                        onClick={() => setSelectedContactForView(null)}
                        className="flex-1 sm:flex-none rounded-lg border border-[#2E3A47] bg-[#24303F] px-4 py-2.5 text-xs font-semibold text-[#DEE4EE] hover:bg-[#333A48] transition-colors"
                    >
                        Close
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            const c = selectedContactForView;
                            setSelectedContactForView(null);
                            setSelectedContactForEdit(c);
                        }}
                        className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md hover:bg-blue-700 transition-colors"
                    >
                        <Edit className="h-4 w-4" />
                        <span>Edit Status / Notes</span>
                    </button>
                </div>
            </div>
        </div>
    );
}