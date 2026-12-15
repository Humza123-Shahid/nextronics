export type Profile = {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    avatar: string | null;
};

export type Address = {
    id: number;
    label: string;
    full_name: string;
    phone_number: string;
    address_line1: string;
    address_line2: string;
    city: string;
    state: string;
    postal_code: string;
    country: string; // ISO 3166-1 alpha-2
    is_default_shipping: boolean;
    is_default_billing: boolean;
};

export type AddressInput = Omit<Address, "id">;

export type ActionState = {
    ok?: boolean;
    message?: string;
    /** DRF-style field errors: { field: ["msg"] } */
    errors?: Record<string, string[]>;
};