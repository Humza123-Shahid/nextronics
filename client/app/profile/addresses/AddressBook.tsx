"use client";

import { useEffect, useRef, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { deleteAddress, saveAddress, setDefaultAddress } from "@/app/profile/actions";
import type { ActionState, Address, AddressInput } from "@/app/lib/types";
import { Alert, Button, Field, SelectField, cx } from "../ui";

// Swap for a full ISO list (e.g. the `countries-list` package) when you need more.
const COUNTRIES: [code: string, name: string][] = [
    ["PK", "Pakistan"], ["US", "United States"], ["GB", "United Kingdom"], ["CA", "Canada"],
    ["AU", "Australia"], ["AE", "United Arab Emirates"], ["SA", "Saudi Arabia"], ["DE", "Germany"], ["IN", "India"],
];
const countryName = (code: string) => COUNTRIES.find(([c]) => c === code)?.[1] ?? code;

const EMPTY: AddressInput = {
    label: "", full_name: "", phone_number: "", address_line1: "", address_line2: "", city: "", state: "",
    postal_code: "", country: "PK", is_default_shipping: false, is_default_billing: false,
};

const linkBtn = "font-medium text-blue-600 hover:underline disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-600";

function Badge({ tone, children }: { tone: "blue" | "green"; children: React.ReactNode }) {
    return (
        <span
            className={cx(
                "rounded-full px-2.5 py-0.5 text-xs font-medium",
                tone === "blue" ? "bg-blue-50 text-blue-700" : "bg-emerald-50 text-emerald-700",
            )}
        >
            {children}
        </span>
    );
}

export default function AddressBook({ addresses }: { addresses: Address[] }) {
    const [editing, setEditing] = useState<Address | "new" | null>(null);
    const [notice, setNotice] = useState<ActionState | null>(null);
    const [busyId, setBusyId] = useState<number | null>(null);
    const [confirmId, setConfirmId] = useState<number | null>(null);
    const [, start] = useTransition();

    function run(id: number, fn: () => Promise<ActionState>) {
        setBusyId(id);
        setNotice(null);
        start(async () => {
            const result = await fn();
            setNotice(result);
            setBusyId(null);
            setConfirmId(null);
        });
    }

    return (
        <div className="space-y-5 my-10">
            <div className="flex max-w-7xl mx-auto flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-xl font-semibold text-slate-900">Address book</h2>
                    <p className="mt-1 text-sm text-slate-500">Your default addresses are pre-selected at checkout.</p>
                </div>
                <Button onClick={() => setEditing("new")} className="w-full sm:w-auto">
                    Add address
                </Button>
            </div>

            {notice?.message && <Alert tone={notice.ok ? "success" : "error"}>{notice.message}</Alert>}

            {addresses.length === 0 ? (
                <div className="rounded-xl max-w-7xl mx-auto border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                    <p className="font-medium text-slate-900">No saved addresses yet</p>
                    <p className="mt-1 text-sm text-slate-500">Add one now to skip typing it at checkout.</p>
                    <Button onClick={() => setEditing("new")} className="mt-5">Add your first address</Button>
                </div>
            ) : (
                <ul className="grid max-w-7xl mx-auto gap-4 md:grid-cols-2">
                    {addresses.map((a) => {
                        const busy = busyId === a.id;
                        return (
                            <li key={a.id} className={cx("flex flex-col rounded-xl border border-slate-200 bg-white p-5", busy && "opacity-60")}>
                                <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-base font-semibold text-slate-900">{a.label || "Address"}</h3>
                                    {a.is_default_shipping && <Badge tone="blue">Default shipping</Badge>}
                                    {a.is_default_billing && <Badge tone="green">Default billing</Badge>}
                                </div>

                                <address className="mt-3 break-words text-sm not-italic leading-6 text-slate-600">
                                    <span className="font-medium text-slate-900">{a.full_name}</span>
                                    <br />
                                    {a.address_line1}
                                    {a.address_line2 && <>, {a.address_line2}</>}
                                    <br />
                                    {[a.city, a.state, a.postal_code].filter(Boolean).join(", ")}
                                    <br />
                                    {countryName(a.country)}
                                    <br />
                                    {a.phone_number}
                                </address>

                                {(!a.is_default_shipping || !a.is_default_billing) && (
                                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                                        {!a.is_default_shipping && (
                                            <button type="button" disabled={busy} className={linkBtn} onClick={() => run(a.id, () => setDefaultAddress(a.id, "shipping"))}>
                                                Set as default shipping
                                            </button>
                                        )}
                                        {!a.is_default_billing && (
                                            <button type="button" disabled={busy} className={linkBtn} onClick={() => run(a.id, () => setDefaultAddress(a.id, "billing"))}>
                                                Set as default billing
                                            </button>
                                        )}
                                    </div>
                                )}

                                <div className="mt-auto pt-4">
                                    <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                                        {confirmId === a.id ? (
                                            <>
                                                <span className="mr-auto text-sm text-slate-600">Delete this address?</span>
                                                <Button variant="secondary" className="px-3 py-1.5" onClick={() => setConfirmId(null)}>Cancel</Button>
                                                <Button variant="danger" className="px-3 py-1.5" loading={busy} onClick={() => run(a.id, () => deleteAddress(a.id))}>
                                                    Delete
                                                </Button>
                                            </>
                                        ) : (
                                            <>
                                                <Button variant="secondary" className="px-3 py-1.5" onClick={() => setEditing(a)}>Edit</Button>
                                                <Button variant="secondary" className="px-3 py-1.5 text-red-600" onClick={() => setConfirmId(a.id)}>Delete</Button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}

            {editing && (
                <AddressDialog
                    key={editing === "new" ? "new" : editing.id}
                    address={editing === "new" ? null : editing}
                    onClose={() => setEditing(null)}
                    onSaved={(s) => {
                        setNotice(s);
                        setEditing(null);
                    }}
                />
            )}
        </div>
    );
}

/* ------------------------------------------------------------------ */

function AddressDialog({
    address,
    onClose,
    onSaved,
}: {
    address: Address | null;
    onClose: () => void;
    onSaved: (s: ActionState) => void;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    const [values, setValues] = useState<AddressInput>(() => {
        if (!address) return EMPTY;
        const { id: _id, ...rest } = address;
        return rest;
    });
    const [state, setState] = useState<ActionState>({});
    const [pending, start] = useTransition();

    // Native <dialog>: focus trapping, Esc to close and a backdrop come for free.
    useEffect(() => {
        const d = ref.current;
        // d?.showModal();
        // return () => d?.close();
        if (d && !d.open) {
            d.showModal();
        }

    }, []);

    const err = (k: string) => state.errors?.[k]?.[0];

    const set =
        (key: keyof AddressInput) =>
            (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
                const t = e.target;
                setValues((v) => ({ ...v, [key]: t instanceof HTMLInputElement && t.type === "checkbox" ? t.checked : t.value }));
            };

    function submit(e: FormEvent) {
        e.preventDefault();
        start(async () => {
            const result = await saveAddress(address?.id ?? null, values);
            if (result.ok) onSaved(result);
            else setState(result);
        });
    }

    return (
        <dialog
            ref={ref}
            onClose={onClose}
            onClick={(e) => e.target === ref.current && onClose()}
            aria-labelledby="address-dialog-title"
            className="m-auto w-full max-w-2xl overflow-y-auto rounded-2xl p-0 backdrop:bg-slate-900/50 max-sm:m-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-screen max-sm:max-w-none max-sm:rounded-none sm:max-h-[90dvh]"
        >
            <form onSubmit={submit}>
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
                    <h2 id="address-dialog-title" className="text-lg font-semibold text-slate-900">
                        {address ? "Edit address" : "Add address"}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                            <path d="M6 6l12 12M18 6L6 18" />
                        </svg>
                    </button>
                </div>

                <div className="space-y-5 px-5 py-5 sm:px-6">
                    {state.message && <Alert tone="error">{state.message}</Alert>}

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Label (optional)" name="label" placeholder="Home, Office…" value={values.label} onChange={set("label")} error={err("label")} />
                        <Field label="Full name" name="full_name" autoComplete="name" required value={values.full_name} onChange={set("full_name")} error={err("full_name")} />
                        <Field label="Phone" name="phone_number" type="tel" autoComplete="tel" required value={values.phone_number} onChange={set("phone_number")} error={err("phone_number")} wrapperClassName="sm:col-span-2" />
                        <Field label="Address line 1" name="address_line1" autoComplete="address-address_line1" required value={values.address_line1} onChange={set("address_line1")} error={err("address_line1")} wrapperClassName="sm:col-span-2" />
                        <Field label="Address line 2 (optional)" name="address_line2" autoComplete="address-address_line2" value={values.address_line2} onChange={set("address_line2")} error={err("address_line2")} wrapperClassName="sm:col-span-2" />
                        <Field label="City" name="city" autoComplete="address-level2" required value={values.city} onChange={set("city")} error={err("city")} />
                        <Field label="State / Province" name="state" autoComplete="address-level1" value={values.state} onChange={set("state")} error={err("state")} />
                        <Field label="Postal code" name="postal_code" autoComplete="postal-code" required value={values.postal_code} onChange={set("postal_code")} error={err("postal_code")} />
                        <SelectField label="Country" name="country" autoComplete="country" required value={values.country} onChange={set("country")} error={err("country")}>
                            {COUNTRIES.map(([code, name]) => (
                                <option key={code} value={code}>{name}</option>
                            ))}
                        </SelectField>
                    </div>

                    <fieldset className="space-y-3">
                        <legend className="sr-only">Defaults</legend>
                        <label className="flex items-center gap-3 text-sm text-slate-700">
                            <input type="checkbox" checked={values.is_default_shipping} onChange={set("is_default_shipping")} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600" />
                            Use as my default shipping address
                        </label>
                        <label className="flex items-center gap-3 text-sm text-slate-700">
                            <input type="checkbox" checked={values.is_default_billing} onChange={set("is_default_billing")} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600" />
                            Use as my default billing address
                        </label>
                    </fieldset>
                </div>

                <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                    <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">Cancel</Button>
                    <Button type="submit" loading={pending} className="w-full sm:w-auto">
                        {address ? "Save changes" : "Save address"}
                    </Button>
                </div>
            </form>
        </dialog>
    );
}