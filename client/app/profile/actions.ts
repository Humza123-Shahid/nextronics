"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api } from "@/app/lib/api";
import type { ActionState, AddressInput } from "@/app/lib/types";

/** Set to true if your backend invalidates tokens on password change (e.g. simplejwt blacklist). */
const LOGOUT_AFTER_PASSWORD_CHANGE = false;

const JSON_HEADERS = { "Content-Type": "application/json" };

async function toState(res: Response, okMessage: string): Promise<ActionState> {
    if (res.ok) return { ok: true, message: okMessage };

    let body: any = null;
    try {
        body = await res.json();
    } catch { }

    if (body && typeof body === "object") {
        const { detail, non_field_errors, ...fields } = body;
        const errors: Record<string, string[]> = {};
        for (const [key, value] of Object.entries(fields)) {
            errors[key] = Array.isArray(value) ? value.map(String) : [String(value)];
        }
        return {
            ok: false,
            errors,
            message:
                detail ??
                non_field_errors?.[0] ??
                (Object.keys(errors).length ? "Please fix the highlighted fields." : "Something went wrong."),
        };
    }
    return { ok: false, message: "Something went wrong. Please try again." };
}

/* ---------- Profile ---------- */

export async function updateProfile(formData: FormData): Promise<ActionState> {
    const avatar = formData.get("avatar");
    if (avatar instanceof File && avatar.size === 0) formData.delete("avatar");
    formData.delete("email"); // read-only

    // No Content-Type header: fetch sets the multipart boundary itself.
    const res = await api("/api/profile/", { method: "PATCH", body: formData });
    const state = await toState(res, "Your details have been saved.");
    if (state.ok) revalidatePath("/profile", "layout");
    return state;
}

/* ---------- Password ---------- */

export async function changePassword(formData: FormData): Promise<ActionState> {
    const current = String(formData.get("current_password") ?? "");
    const next = String(formData.get("new_password") ?? "");
    const confirm = String(formData.get("confirm_password") ?? "");

    if (next !== confirm) {
        return { ok: false, errors: { confirm_password: ["Passwords do not match."] } };
    }
    if (next === current) {
        return { ok: false, errors: { new_password: ["New password must be different from the current one."] } };
    }

    const res = await api("/api/auth/password/change/", {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ current_password: current, new_password: next }),
    });
    const state = await toState(res, "Password updated.");

    if (state.ok && LOGOUT_AFTER_PASSWORD_CHANGE) {
        const jar = await cookies();
        jar.delete("access");
        jar.delete("refresh");
        redirect("/login?passwordChanged=1");
    }
    return state;
}

/* ---------- Addresses ---------- */

export async function saveAddress(id: number | null, data: AddressInput): Promise<ActionState> {
    const res = await api(id ? `/api/addresses/${id}/` : "/api/addresses/", {
        method: id ? "PUT" : "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify(data),
    });
    const state = await toState(res, id ? "Address updated." : "Address added.");
    if (state.ok) revalidatePath("/profile/addresses");
    return state;
}

export async function setDefaultAddress(id: number, type: "shipping" | "billing"): Promise<ActionState> {
    const res = await api(`/api/addresses/${id}/set-default/`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ type }),
    });
    const state = await toState(res, `Default ${type} address updated.`);
    if (state.ok) revalidatePath("/profile/addresses");
    return state;
}

export async function deleteAddress(id: number): Promise<ActionState> {
    const res = await api(`/api/addresses/${id}/`, { method: "DELETE" });
    const state = await toState(res, "Address deleted.");
    if (state.ok) revalidatePath("/profile/addresses");
    return state;
}

/* ---------- Session ---------- */

/** Optional: pass this as `onSignOut` to <UserMenu /> if you don't already have a sign-out handler. */
export async function signOut(): Promise<void> {
    const jar = await cookies();
    jar.delete("access");
    jar.delete("refresh");
    redirect("/login");
}