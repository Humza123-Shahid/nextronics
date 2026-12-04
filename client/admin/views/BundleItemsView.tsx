"use client";

import React, { useState } from "react";
import { Search, Plus, Trash2, Edit, Eye, List, Grid } from "lucide-react";
import Breadcrumb from "../components/Breadcrumb";
import AddBundleItemModal from "../components/AddBundleItemModal";
import EditBundleItemModal from "../components/EditBundleItemModal";
import ViewBundleItemModal from "../components/ViewBundleItemModal";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal";
import { useAdmin } from "../context/AdminContext";

export default function BundleItemsView() {
    const {
        bundleItems,
        bundles,
        productVariants,
        products,
        deleteBundleItem,
        setIsAddBundleItemModalOpen,
        setSelectedBundleItemForView,
        setSelectedBundleItemForEdit,
    } = useAdmin();

    const [search, setSearch] = useState("");
    const [selectedBundleFilter, setSelectedBundleFilter] = useState("All");
    const [viewMode, setViewMode] = useState<"table" | "grid">("table");
    const [itemToDelete, setItemToDelete] = useState<any | null>(null);

    const resolveDisplayFields = (item: any) => {
        const bundleId =
            item.bundle_id ?? (typeof item.bundle === "object" ? item.bundle?.id : item.bundle);
        const variantId =
            item.product_variant_id ??
            (typeof item.product_variant === "object"
                ? item.product_variant?.id
                : item.product_variant);

        const matchedBundle = bundles.find((b: any) => Number(b.id) === Number(bundleId));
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

        const bundleName =
            matchedBundle?.name ||
            (typeof item.bundle === "object" ? item.bundle?.name : null) ||
            item.bundle_name ||
            (bundleId ? `Bundle #${bundleId}` : "N/A");

        const productName =
            matchedProduct?.name ||
            (typeof matchedVariant?.product === "object"
                ? (matchedVariant.product as any)?.name
                : null) ||
            item.product_name ||
            "Product";

        const sku =
            matchedVariant?.sku ||
            (typeof item.product_variant === "object"
                ? item.product_variant?.sku
                : null) ||
            item.product_variant_sku ||
            (variantId ? `Variant #${variantId}` : "N/A");

        return {
            bundleId,
            variantId,
            bundleName,
            productName,
            sku,
            variantLabel: `${productName} (${sku})`,
        };
    };

    const filteredItems = bundleItems.filter((item: any) => {
        const { bundleId, bundleName, productName, sku } = resolveDisplayFields(item);
        const matchesBundle =
            selectedBundleFilter === "All" || String(bundleId) === String(selectedBundleFilter);
        const q = search.toLowerCase();
        const matchesSearch =
            bundleName.toLowerCase().includes(q) ||
            productName.toLowerCase().includes(q) ||
            sku.toLowerCase().includes(q) ||
            String(item.id).toLowerCase().includes(q);
        return matchesBundle && matchesSearch;
    });

    return (
        <div className="mx-auto max-w-7xl">
            <Breadcrumb pageName="Bundle Items Management" />

            {/* Filter and Actions Bar */}
            <div className="mb-6 rounded-xl border border-[#2E3A47] bg-[#24303F] p-4 sm:p-6 shadow-md">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A99AD]" />
                        <input
                            type="text"
                            placeholder="Search by bundle, product or SKU..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full rounded-lg border border-[#2E3A47] bg-[#1C2434] py-2.5 pl-10 pr-4 text-xs sm:text-sm text-white placeholder-[#8A99AD] focus:border-blue-500 focus:outline-none"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        {/* Bundle Filter Select */}
                        <select
                            value={selectedBundleFilter}
                            onChange={(e) => setSelectedBundleFilter(e.target.value)}
                            className="rounded-lg border border-[#2E3A47] bg-[#1C2434] px-3 py-2 text-xs font-medium text-[#DEE4EE] focus:outline-none"
                        >
                            <option value="All">All Bundles</option>
                            {bundles.map((b: any) => (
                                <option key={b.id} value={b.id}>
                                    {b.name}
                                </option>
                            ))}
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
                            onClick={() => setIsAddBundleItemModalOpen(true)}
                            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Add Bundle Item</span>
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
                                    <th className="py-4 px-4 sm:px-6">Product Variant (Product &amp; SKU)</th>
                                    <th className="py-4 px-4 sm:px-6">SKU</th>
                                    <th className="py-4 px-4 sm:px-6">Quantity</th>
                                    <th className="py-4 px-4 sm:px-6 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#2E3A47]/60 text-sm">
                                {filteredItems.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="py-12 text-center text-xs text-[#8A99AD]">
                                            No bundle items found.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredItems.map((item: any) => {
                                        const { bundleName, productName, sku } = resolveDisplayFields(item);

                                        return (
                                            <tr
                                                key={item.id}
                                                className="hover:bg-[#1C2434]/60 transition-colors"
                                            >
                                                <td className="py-4 px-4 sm:px-6">
                                                    <p className="font-semibold text-white truncate text-xs sm:text-sm">
                                                        {bundleName}
                                                    </p>
                                                </td>

                                                <td className="py-4 px-4 sm:px-6">
                                                    <p className="font-medium text-white truncate text-xs sm:text-sm">
                                                        {productName}
                                                    </p>
                                                </td>

                                                <td className="py-4 px-4 sm:px-6 font-mono text-xs text-[#8A99AD]">
                                                    {sku}
                                                </td>

                                                <td className="py-4 px-4 sm:px-6 text-xs font-bold text-white">
                                                    {item.quantity ?? 1} units
                                                </td>

                                                <td className="py-4 px-4 sm:px-6 text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedBundleItemForView(item)}
                                                            className="p-1.5 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-md transition-colors"
                                                            title="View details"
                                                        >
                                                            <Eye className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedBundleItemForEdit(item)}
                                                            className="p-1.5 text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-md transition-colors"
                                                            title="Edit bundle item"
                                                        >
                                                            <Edit className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setItemToDelete(item)}
                                                            className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-md transition-colors"
                                                            title="Delete bundle item"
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
                    {filteredItems.map((item: any) => {
                        const { bundleName, productName, sku } = resolveDisplayFields(item);

                        return (
                            <div
                                key={item.id}
                                className="rounded-xl border border-[#2E3A47] bg-[#24303F] p-4 shadow-md flex flex-col justify-between hover:border-blue-500/50 transition-all"
                            >
                                <div>
                                    <div className="flex items-center justify-between text-xs text-[#8A99AD] font-mono mb-2">
                                        <span className="truncate">{sku}</span>
                                        <span className="uppercase text-[10px] font-bold text-blue-400 shrink-0">
                                            Qty: {item.quantity ?? 1}
                                        </span>
                                    </div>
                                    <h4 className="font-semibold text-white text-sm line-clamp-1">
                                        {productName}
                                    </h4>
                                    <p className="text-xs text-[#8A99AD] mt-1 line-clamp-1">
                                        Bundle: {bundleName}
                                    </p>
                                </div>

                                <div className="mt-4 pt-3 border-t border-[#2E3A47] flex items-center justify-between">
                                    <span className="text-xs font-semibold text-[#DEE4EE]">
                                        {item.quantity ?? 1}x in bundle
                                    </span>

                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => setSelectedBundleItemForView(item)}
                                            className="p-1.5 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-lg transition-colors"
                                        >
                                            <Eye className="h-4 w-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedBundleItemForEdit(item)}
                                            className="p-1.5 text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-lg transition-colors"
                                        >
                                            <Edit className="h-4 w-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setItemToDelete(item)}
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

            <AddBundleItemModal />
            <EditBundleItemModal />
            <ViewBundleItemModal />

            <ConfirmDeleteModal
                isOpen={itemToDelete !== null}
                onClose={() => setItemToDelete(null)}
                onConfirm={() => {
                    if (itemToDelete) {
                        deleteBundleItem(itemToDelete.id);
                    }
                }}
                title="Delete Bundle Item"
                itemName={
                    itemToDelete
                        ? `${resolveDisplayFields(itemToDelete).variantLabel} (${resolveDisplayFields(itemToDelete).bundleName})`
                        : ""
                }
                itemType="Bundle Item"
            />
        </div>
    );
}