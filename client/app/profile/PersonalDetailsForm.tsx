"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { updateProfile } from "./actions";
import type { Profile } from "@/app/lib/types";
import { Alert, Avatar, Button, Card, Field } from "./ui";
import { useFormAction } from "./useFormAction";

const MAX_BYTES = 2 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function PersonalDetailsForm({ profile }: { profile: Profile }) {
    const { state, pending, onSubmit } = useFormAction(updateProfile);
    const [preview, setPreview] = useState<string | null>(profile.avatar);
    const [fileError, setFileError] = useState<string>();
    const blobRef = useRef<string | null>(null);

    useEffect(() => () => { if (blobRef.current) URL.revokeObjectURL(blobRef.current); }, []);

    function onFile(e: ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!TYPES.includes(file.type)) {
            setFileError("Use a JPG, PNG or WebP image.");
            e.target.value = "";
            return;
        }
        if (file.size > MAX_BYTES) {
            setFileError("Image must be 2 MB or smaller.");
            e.target.value = "";
            return;
        }
        setFileError(undefined);
        if (blobRef.current) URL.revokeObjectURL(blobRef.current);
        blobRef.current = URL.createObjectURL(file);
        setPreview(blobRef.current);
    }

    const err = (k: string) => state.errors?.[k]?.[0];
    const name = `${profile.first_name} ${profile.last_name}`.trim() || profile.email;

    return (
        <Card title="Personal details" description="This information is used for your orders and account.">
            <form onSubmit={onSubmit} className="space-y-6">
                {state.message && <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>}

                <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                    <Avatar src={preview} name={name} className="h-20 w-20 shrink-0 text-2xl" />
                    <div>
                        <label className="inline-flex cursor-pointer items-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-600">
                            Change photo
                            <input type="file" name="avatar" accept={TYPES.join(",")} onChange={onFile} className="sr-only" />
                        </label>
                        <p className={fileError || err("avatar") ? "mt-1.5 text-sm text-red-600" : "mt-1.5 text-xs text-slate-500"}>
                            {fileError ?? err("avatar") ?? "JPG, PNG or WebP, up to 2 MB."}
                        </p>
                    </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="First name" name="first_name" defaultValue={profile.first_name} autoComplete="given-name" required error={err("first_name")} />
                    <Field label="Last name" name="last_name" defaultValue={profile.last_name} autoComplete="family-name" required error={err("last_name")} />
                    <Field label="Email" name="email" type="email" value={profile.email} readOnly disabled hint="Contact support to change your email address." />
                    <Field label="Phone" name="phone" type="tel" defaultValue={profile.phone} autoComplete="tel" placeholder="+92 300 1234567" error={err("phone")} />
                </div>

                <div className="flex justify-end border-t border-slate-100 pt-5">
                    <Button type="submit" loading={pending} className="w-full sm:w-auto">
                        Save changes
                    </Button>
                </div>
            </form>
        </Card>
    );
}