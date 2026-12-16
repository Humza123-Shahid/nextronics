"use client";

import { useEffect, useState } from "react";
import { changePassword } from "@/app/profile/actions";
import { Alert, Button, Field, cx } from "../ui";
import { useFormAction } from "../useFormAction";

function strength(pw: string) {
    let score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 12) score++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
    if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
    return score; // 0-4
}

const LABELS = ["Too short", "Weak", "Fair", "Good", "Strong"];
const COLORS = ["bg-slate-300", "bg-red-500", "bg-amber-500", "bg-lime-500", "bg-emerald-500"];

function PasswordField(props: React.ComponentProps<typeof Field>) {
    const [show, setShow] = useState(false);
    return (
        <Field
            {...props}
            type={show ? "text" : "password"}
            className="pr-16"
            trailing={
                <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    aria-label={show ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 px-3.5 text-sm font-medium text-blue-600 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600"
                >
                    {show ? "Hide" : "Show"}
                </button>
            }
        />
    );
}

export default function PasswordForm() {
    const { state, pending, onSubmit } = useFormAction(changePassword, { resetOnSuccess: true });
    const [next, setNext] = useState("");
    const score = strength(next);

    // The new-password input is controlled (for the strength meter), so clear it after a successful change.
    useEffect(() => {
        if (state.ok) setNext("");
    }, [state]);
    const err = (k: string) => state.errors?.[k]?.[0];

    return (
        <form onSubmit={onSubmit} className="max-w-xl space-y-5">
            {state.message && <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>}

            <PasswordField label="Current password" name="current_password" autoComplete="current-password" required error={err("current_password")} />

            <div>
                <PasswordField
                    label="New password"
                    name="new_password"
                    autoComplete="new-password"
                    minLength={5}
                    required
                    value={next}
                    onChange={(e) => setNext(e.target.value)}
                    error={err("new_password")}
                />
                {/* {next && (
                    <div className="mt-2" aria-live="polite">
                        <div className="flex gap-1.5">
                            {[1, 2, 3, 4].map((i) => (
                                <span key={i} className={cx("h-1.5 flex-1 rounded-full", i <= score ? COLORS[score] : "bg-slate-200")} />
                            ))}
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500">Strength: {LABELS[score]}</p>
                    </div>
                )} */}
            </div>

            <PasswordField label="Confirm new password" name="confirm_password" autoComplete="new-password" required error={err("confirm_password")} />

            <div className="pt-1">
                <Button type="submit" loading={pending} className="w-full sm:w-auto">
                    Update password
                </Button>
            </div>
        </form>
    );
}