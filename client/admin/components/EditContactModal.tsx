"use client";

import React, { useState, useEffect } from "react";
import { X, Save, Edit3 } from "lucide-react";
import { useAdmin } from "../context/AdminContext";
import { ContactStatus } from "../types";

export default function EditContactModal() {
    const {
        selectedContactForEdit,
        setSelectedContactForEdit,
        updateContact,
    } = useAdmin();

    const [formData, setFormData] = useState<{
        status: ContactStatus;
        admin_notes: string;
    }>({
        status: "new",
        admin_notes: "",
    });

    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (selectedContactForEdit) {
            setFormData({
                status: selectedContactForEdit.status || "new",
                admin_notes: selectedContactForEdit.admin_notes || "",
            });
        }
    }, [selectedContactForEdit]);

    if (!selectedContactForEdit) return null;

    const handleInputChange = (
        e: React.ChangeEvent<HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            if (updateContact) {
                await updateContact(selectedContactForEdit.id, {
                    status: formData.status,
                    admin_notes: formData.admin_notes,
                });
            }
            setSelectedContactForEdit(null);
        } catch (err) {
            console.error("Failed to update contact:", err);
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
                            <h3 className="text-lg font-bold text-white">Edit Contact Message</h3>
                            <p className="text-xs text-[#8A99AD]">ID: #{selectedContactForEdit.id}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setSelectedContactForEdit(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8A99AD] hover:bg-[#24303F] hover:text-white transition-colors"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Form Body */}
                <form onSubmit={handleSubmit} className="mt-5 space-y-4 text-xs">
                    {/* Row 1: Name & Email (Read-only) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-[#8A99AD] font-medium">Sender Name (Read-only)</label>
                            <input
                                type="text"
                                value={selectedContactForEdit.name || ""}
                                readOnly
                                disabled
                                className="w-full rounded-lg border border-[#2E3A47] bg-[#1C2434]/60 px-3 py-2 text-[#8A99AD] cursor-not-allowed focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-[#8A99AD] font-medium">Email Address (Read-only)</label>
                            <input
                                type="email"
                                value={selectedContactForEdit.email || ""}
                                readOnly
                                disabled
                                className="w-full rounded-lg border border-[#2E3A47] bg-[#1C2434]/60 px-3 py-2 text-[#8A99AD] cursor-not-allowed focus:outline-none"
                            />
                        </div>
                    </div>

                    {/* Row 2: Subject (Read-only) */}
                    <div>
                        <label className="mb-1 block text-[#8A99AD] font-medium">Subject (Read-only)</label>
                        <input
                            type="text"
                            value={selectedContactForEdit.subject || ""}
                            readOnly
                            disabled
                            className="w-full rounded-lg border border-[#2E3A47] bg-[#1C2434]/60 px-3 py-2 text-[#8A99AD] cursor-not-allowed focus:outline-none"
                        />
                    </div>

                    {/* Row 3: Message (Read-only) */}
                    <div>
                        <label className="mb-1 block text-[#8A99AD] font-medium">Message (Read-only)</label>
                        <textarea
                            rows={4}
                            value={selectedContactForEdit.message || ""}
                            readOnly
                            disabled
                            className="w-full rounded-lg border border-[#2E3A47] bg-[#1C2434]/60 px-3 py-2 text-[#8A99AD] cursor-not-allowed focus:outline-none"
                        />
                    </div>

                    {/* Row 4: Editable Status */}
                    <div>
                        <label className="mb-1 block text-white font-medium">Status</label>
                        <select
                            name="status"
                            value={formData.status}
                            onChange={handleInputChange}
                            className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white focus:border-blue-500 focus:outline-none"
                        >
                            <option value="new">New</option>
                            <option value="read">Read</option>
                            <option value="replied">Replied</option>
                            <option value="resolved">Resolved</option>
                        </select>
                    </div>

                    {/* Row 5: Editable Admin Notes */}
                    <div>
                        <label className="mb-1 block text-white font-medium">Admin Notes</label>
                        <textarea
                            name="admin_notes"
                            rows={3}
                            placeholder="Add internal notes about this inquiry..."
                            value={formData.admin_notes}
                            onChange={handleInputChange}
                            className="w-full rounded-lg border border-[#2E3A47] bg-[#24303F] px-3 py-2 text-white placeholder-[#8A99AD] focus:border-blue-500 focus:outline-none"
                        />
                    </div>

                    {/* Submit & Cancel Actions */}
                    <div className="mt-6 flex items-center justify-end gap-2.5 pt-4 border-t border-[#2E3A47]">
                        <button
                            type="button"
                            onClick={() => setSelectedContactForEdit(null)}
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