import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { api } from "./api";
import type { Address, Profile } from "./types";

// React `cache` de-duplicates these calls within a single request,
// so the layout and the page can both call getProfile() for one API hit.

export const getProfile = cache(async (): Promise<Profile> => {
    const res = await api("/api/profile/");
    if (res.status === 401 || res.status === 403) redirect("/signin?next=/profile");
    if (!res.ok) throw new Error("Could not load your profile.");
    return res.json();
});

export const getAddresses = cache(async (): Promise<Address[]> => {
    const res = await api("/api/addresses/");
    if (res.status === 401 || res.status === 403) redirect("/signin?next=/profile/addresses");
    if (!res.ok) throw new Error("Could not load your addresses.");
    const data = await res.json();
    return Array.isArray(data) ? data : data.results; // supports DRF pagination
});


export const CheckAuth = cache(async (): Promise<Profile> => {
    const res = await api("/api/profile/");
    if (res.status === 401 || res.status === 403) redirect("/signin?next=/profile/security");
    if (!res.ok) throw new Error("Could not load your profile.");
    return res.json();
});