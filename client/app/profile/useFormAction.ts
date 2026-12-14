"use client";

import { useState, useTransition, type FormEvent } from "react";
import type { ActionState } from "@/app/lib/types";

/**
 * Runs a server action on submit without React 19's automatic form reset,
 * so users keep what they typed when the server returns validation errors.
 */
export function useFormAction(
    action: (fd: FormData) => Promise<ActionState>,
    { resetOnSuccess = false }: { resetOnSuccess?: boolean } = {},
) {
    const [state, setState] = useState<ActionState>({});
    const [pending, start] = useTransition();

    function onSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        start(async () => {
            const result = await action(data);
            setState(result);
            if (result.ok && resetOnSuccess) form.reset();
        });
    }

    return { state, pending, onSubmit, setState };
}