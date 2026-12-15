/* eslint-disable @next/next/no-img-element */
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/**
 * Same horizontal rhythm as the shop page: 196px side margins on a 1920px screen,
 * shrinking to 16px on phones. If you already have a shared container class
 * (the one your header/shop page uses), swap it in here so everything lines up.
 */
export const container = "mx-auto w-full max-w-[1584px] px-4 sm:px-6 lg:px-8";

const inputBase =
    "block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500";
const inputState = (error?: string) =>
    error
        ? "border-red-500 focus:border-red-500 focus:ring-red-500/25"
        : "border-slate-300 focus:border-blue-600 focus:ring-blue-600/25";

function Message({ id, error, hint }: { id: string; error?: string; hint?: string }) {
    if (error) return <p id={`${id}-msg`} className="mt-1.5 text-sm text-red-600">{error}</p>;
    if (hint) return <p id={`${id}-msg`} className="mt-1.5 text-xs text-slate-500">{hint}</p>;
    return null;
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
    label: string;
    error?: string;
    hint?: string;
    wrapperClassName?: string;
    trailing?: ReactNode;
};

export function Field({ label, error, hint, wrapperClassName, trailing, className, id, name, ...rest }: FieldProps) {
    const fid = id ?? name ?? label;
    return (
        <div className={wrapperClassName}>
            <label htmlFor={fid} className="mb-1.5 block text-sm font-medium text-slate-700">
                {label}
            </label>
            <div className="relative">
                <input
                    id={fid}
                    name={name}
                    aria-invalid={!!error}
                    aria-describedby={error || hint ? `${fid}-msg` : undefined}
                    className={cx(inputBase, inputState(error), className)}
                    {...rest}
                />
                {trailing}
            </div>
            <Message id={fid} error={error} hint={hint} />
        </div>
    );
}

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
    label: string;
    error?: string;
    wrapperClassName?: string;
};

export function SelectField({ label, error, wrapperClassName, className, id, name, children, ...rest }: SelectProps) {
    const fid = id ?? name ?? label;
    return (
        <div className={wrapperClassName}>
            <label htmlFor={fid} className="mb-1.5 block text-sm font-medium text-slate-700">
                {label}
            </label>
            <select
                id={fid}
                name={name}
                aria-invalid={!!error}
                aria-describedby={error ? `${fid}-msg` : undefined}
                className={cx(inputBase, inputState(error), className)}
                {...rest}
            >
                {children}
            </select>
            <Message id={fid} error={error} />
        </div>
    );
}

function Spinner() {
    return (
        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" />
            <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        </svg>
    );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "secondary" | "danger";
    loading?: boolean;
};

const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700",
    secondary: "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
    danger: "bg-red-600 text-white hover:bg-red-700",
};

export function Button({ variant = "primary", loading, disabled, className, children, type = "button", ...rest }: ButtonProps) {
    return (
        <button
            type={type}
            disabled={disabled || loading}
            className={cx(
                "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60",
                variants[variant],
                className,
            )}
            {...rest}
        >
            {loading && <Spinner />}
            {children}
        </button>
    );
}

export function Alert({ tone, children }: { tone: "success" | "error"; children: ReactNode }) {
    return (
        <div
            role={tone === "error" ? "alert" : "status"}
            className={cx(
                "max-w-7xl mx-auto rounded-lg border px-4 py-3 text-sm",
                tone === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800",
            )}
        >
            {children}
        </div>
    );
}

export function Card({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
    return (
        <section className="max-w-7xl mx-auto my-10 rounded-xl border border-slate-200 bg-white">
            <header className="border-b border-slate-200 px-5 py-4 sm:px-6">
                <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
                {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
            </header>
            <div className="p-5 sm:p-6">{children}</div>
        </section>
    );
}

export function Avatar({ src, name, className }: { src?: string | null; name: string; className?: string }) {
    const initials =
        name.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]!.toUpperCase()).join("") || "?";
    return src ? (
        <img src={src} alt="" className={cx("rounded-full object-cover", className)} />
    ) : (
        <span
            aria-hidden
            className={cx("inline-flex items-center justify-center rounded-full bg-blue-600 font-semibold text-white", className)}
        >
            {initials}
        </span>
    );
}