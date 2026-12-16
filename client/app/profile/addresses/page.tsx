import type { Metadata } from "next";
import { getAddresses } from "@/app/lib/data";
import AddressBook from "./AddressBook";
import Footer from '../../components/Footer';
import HeaderWithCart from "../../components/HeaderWithCart";

export const metadata: Metadata = { title: "Address book" };

export default async function AddressesPage() {
    const addresses = await getAddresses();
    return (
        <>
            <HeaderWithCart />
            <AddressBook addresses={addresses} />;
            <Footer />
        </>
    )
}