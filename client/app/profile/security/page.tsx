import type { Metadata } from "next";
import PasswordForm from "./PasswordForm";
import { Button, Card } from "../ui";
import { CheckAuth } from "@/app/lib/data";
import Footer from '../../components/Footer';
import HeaderWithCart from "../../components/HeaderWithCart";

export const metadata: Metadata = { title: "Password & security" };

export default async function SecurityPage() {
    const profile = await CheckAuth();
    return (
        <>
            <HeaderWithCart />
            <div className="max-w-7xl mx-auto space-y-6">
                <Card title="Change password" description="Choose a strong password you don't use on other sites.">
                    <PasswordForm />
                </Card>

                {/* Placeholder until the backend supports TOTP (django-allauth MFA / django-otp). */}
                <Card title="Two-factor authentication" description="Add a second step when you sign in.">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm text-slate-600">
                            Status: <span className="font-medium text-slate-900">Not enabled</span>
                        </p>
                        <Button variant="secondary" disabled className="w-full sm:w-auto">
                            Coming soon
                        </Button>
                    </div>
                </Card>
            </div>
            <Footer />
        </>
    );
}