import type { Metadata } from "next";
import { getProfile } from "@/app/lib/data";
import PersonalDetailsForm from "./PersonalDetailsForm";

export const metadata: Metadata = { title: "Personal details" };

export default async function ProfilePage() {
    const profile = await getProfile();
    return <PersonalDetailsForm profile={profile} />;
}