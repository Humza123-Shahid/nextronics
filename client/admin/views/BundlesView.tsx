"use client";

import React, { useState } from "react";
import { Search, Plus, Trash2, Edit, Eye, List, Grid } from "lucide-react";
import Breadcrumb from "../components/Breadcrumb";
import AddBundleModal from "../components/AddBundleModal";
import EditBundleModal from "../components/EditBundleModal";
import ViewBundleModal from "../components/ViewBundleModal";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal";
import { useAdmin } from "../context/AdminContext";

export default function BundlesView() {
    const {
        bundles,
        deleteBundle,
        setIsAddBundleModalOpen,
        setSelectedBundleForView,
        setSelectedBundleForEdit,
        productVariants,
        products,
    } = useAdmin();

    const [search, setSearch] = useState("");
    const [selectedStatus, setSelectedStatus] = useState<"All" | "active" | "inactive">("All");
    const [selectedDiscountType, setSelectedDiscountType] = useState<string>("All");
    const [viewMode, setViewMode] = useState<"table" | "grid">("table");
    const [bundleToDelete, setBundleToDelete] = useState<any | null>(null);

    const getVariantDisplay = (b: any) => {
        if (b.primary_variant_label) return b.primary_variant_label;

        const variantId =
            b.primary_variant_id ??
            (typeof b.primary_variant === "object" ? b.primary_variant?.id : b.primary_variant);

        const matchedVariant = productVariants.find(
            (v: any) => Number(v.id) === Number(variantId)
        );
        const parentProductId =
            matchedVariant?.product_id ??
            (typeof matchedVariant?.product === "object"
                ? (matchedVariant.product as any)?.id
                : matchedVariant?.product);
        const matchedProduct = products.find(
            (p: any) => Number(p.id) === Number(parentProductId)
        );

        const prodName =
            matchedProduct?.name ||
            (typeof matchedVariant?.product === "object"
                ? (matchedVariant.product as any)?.name
                : null) ||
            "Product";
        const sku =
            matchedVariant?.sku ||
            (typeof b.primary_variant === "object" ? b.primary_variant?.sku : null) ||
            `Variant #${variantId}`;

        return `${prodName} (${sku})`;
    };

    const formatDiscountValue = (b: any) => {
        const val = Number(b.discount_value ?? 0).toFixed(2);
        return b.discount_type === "PERCENTAGE" ? `${val}%` : `$${val}`;
    };

    const filteredBundles = bundles.filter((b: any) => {
        const matchesStatus =
            selectedStatus === "All" ||
            (selectedStatus === "active" && Boolean(b.is_active)) ||
            (selectedStatus === "inactive" && !Boolean(b.is_active));

        const matchesDiscount =
            selectedDiscountType === "All" || b.discount_type === selectedDiscountType;

        const variantLabel = getVariantDisplay(b).toLowerCase();
        const matchesSearch =
            b.name?.toLowerCase().includes(search.toLowerCase()) ||
            variantLabel.includes(search.toLowerCase()) ||
            b.discount_type?.toLowerCase().includes(search.toLowerCase());

        return matchesStatus && matchesDiscount && matchesSearch;
    });

    return (
        <div className="mx-auto max-w-7xl">
            <Breadcrumb pageName="Bundles Management" />

            {/* Filter and Actions Bar */}
            <div className="mb-6 rounded-xl border border-[#2E3A47] bg-[#24303F] p-4 sm:p-6 shadow-md">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A99AD]" />
                        <input
                            type="text"
                            placeholder="Search by bundle name, product or SKU..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full rounded-lg border border-[#2E3A47] bg-[#1C2434] py-2.5 pl-10 pr-4 text-xs sm:text-sm text-white placeholder-[#8A99AD] focus:border-blue-500 focus:outline-none"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        {/* Discount Type Filter */}
                        <select
                            value={selectedDiscountType}
                            onChange={(e) => setSelectedDiscountType(e.target.value)}
                            className="rounded-lg border border-[#2E3A47] bg-[#1C2434] px-3 py-2 text-xs font-medium text-[#DEE4EE] focus:outline-none"
                        >
                            <option value="All">All Discounts</option>
                            <option value="PERCENTAGE">Percentage</option>
                            <option value="FIXED">Fixed Amount</option>
                        </select>

                        {/* Active Status Filter */}
                        <select
                            value={selectedStatus}
                            onChange={(e) => setSelectedStatus(e.target.value as any)}
                            className="rounded-lg border border-[#2E3A47] bg-[#1C2434] px-3 py-2 text-xs font-medium text-[#DEE4EE] focus:outline-none"
                        >
                            <option value="All">All Statuses</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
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
                            onClick={() => setIsAddBundleModalOpen(true)}
                            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Add Bundle</span>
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
                                    <th className="py-4 px-4 sm:px-6">Bundle</th>
                                    <th className="py-4 px-4 sm:px-6">Primary Variant (SKU)</th>
                                    <th className="py-4 px-4 sm:px-6">Discount Type</th>
                                    <th className="py-4 px-4 sm:px-6">Discount Value</th>
                                    <th className="py-4 px-4 sm:px-6">Status</th>
                                    <th className="py-4 px-4 sm:px-6 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#2E3A47]/60 text-sm">
                                {filteredBundles.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-12 text-center text-xs text-[#8A99AD]">
                                            No bundles found.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredBundles.map((b: any) => {
                                        const statusBadge = b.is_active
                                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                            : "bg-rose-500/10 text-rose-400 border-rose-500/20";

                                        return (
                                            <tr key={b.id} className="hover:bg-[#1C2434]/60 transition-colors">
                                                <td className="py-4 px-4 sm:px-6">
                                                    <p className="font-semibold text-white truncate text-xs sm:text-sm">
                                                        {b.name}
                                                    </p>
                                                    <p className="text-[11px] text-[#8A99AD] font-mono">ID: #{b.id}</p>
                                                </td>

                                                <td className="py-4 px-4 sm:px-6 font-mono text-xs text-[#DEE4EE]">
                                                    {getVariantDisplay(b)}
                                                </td>

                                                <td className="py-4 px-4 sm:px-6 text-xs text-[#8A99AD] uppercase font-semibold">
                                                    {b.discount_type}
                                                </td>

                                                <td className="py-4 px-4 sm:px-6 font-bold text-white text-xs sm:text-sm">
                                                    {formatDiscountValue(b)}
                                                </td>

                                                <td className="py-4 px-4 sm:px-6">
                                                    <span
                                                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border uppercase ${statusBadge}`}
                                                    >
                                                        {b.is_active ? "Active" : "Inactive"}
                                                    </span>
                                                </td>

                                                <td className="py-4 px-4 sm:px-6 text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedBundleForView(b)}
                                                            className="p-1.5 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-md transition-colors"
                                                            title="View details"
                                                        >
                                                            <Eye className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedBundleForEdit(b)}
                                                            className="p-1.5 text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-md transition-colors"
                                                            title="Edit bundle"
                                                        >
                                                            <Edit className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setBundleToDelete(b)}
                                                            className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-md transition-colors"
                                                            title="Delete bundle"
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
                    {filteredBundles.map((b: any) => (
                        <div
                            key={b.id}
                            className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-4 shadow-md flex flex-col justify-between hover:border-blue-500/50 transition-all"
                        >
                            <div>
                                <div className="flex items-center justify-between text-xs text-[#8A99AD] font-mono mb-2">
                                    <span>#{b.id}</span>
                                    <span
                                        className={`uppercase text-[10px] font-bold ${b.is_active ? "text-emerald-400" : "text-rose-400"
                                            }`}
                                    >
                                        {b.is_active ? "Active" : "Inactive"}
                                    </span>
                                </div>
                                <h4 className="font-semibold text-white text-sm line-clamp-1">{b.name}</h4>
                                <p className="text-xs text-[#8A99AD] mt-1 font-mono line-clamp-2">
                                    {getVariantDisplay(b)}
                                </p>
                            </div>

                            <div className="mt-4 pt-3 border-t border-[#2E3A47] flex items-center justify-between">
                                <div>
                                    <span className="text-base font-bold text-white">
                                        {formatDiscountValue(b)}
                                    </span>
                                    <span className="block text-[10px] text-[#8A99AD] uppercase">
                                        {b.discount_type}
                                    </span>
                                </div>

                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedBundleForView(b)}
                                        className="p-1.5 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-lg transition-colors"
                                    >
                                        <Eye className="h-4 w-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedBundleForEdit(b)}
                                        className="p-1.5 text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-lg transition-colors"
                                    >
                                        <Edit className="h-4 w-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setBundleToDelete(b)}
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

            <AddBundleModal />
            <EditBundleModal />
            <ViewBundleModal />

            <ConfirmDeleteModal
                isOpen={bundleToDelete !== null}
                onClose={() => setBundleToDelete(null)}
                onConfirm={() => {
                    if (bundleToDelete) {
                        deleteBundle(bundleToDelete.id);
                    }
                }}
                title="Delete Bundle"
                itemName={bundleToDelete?.name || ""}
                itemType="Bundle"
            />
        </div>
    );
}