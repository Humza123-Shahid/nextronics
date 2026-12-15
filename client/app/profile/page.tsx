import type { Metadata } from "next";
import { getProfile } from "@/app/lib/data";
import PersonalDetailsForm from "./PersonalDetailsForm";
import Footer from '../components/Footer';
import HeaderWithCart from "../components/HeaderWithCart";

export const metadata: Metadata = { title: "Personal details" };

export default async function ProfilePage() {
    const profile = await getProfile();

    return (
        <>
            <HeaderWithCart />
            <PersonalDetailsForm profile={profile} />
            <Footer />
        </>
    );
}
