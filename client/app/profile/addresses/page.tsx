import type { Metadata } from "next";
import { getAddresses } from "@/app/lib/data";
import AddressBook from "./AddressBook";

export const metadata: Metadata = { title: "Address book" };

export default async function AddressesPage() {
    const addresses = await getAddresses();
    return <AddressBook addresses={addresses} />;
}