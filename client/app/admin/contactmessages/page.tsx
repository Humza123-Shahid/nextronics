import ContactsView from "@/admin/views/ContactsView";
import AdminLayout from "@/admin/views/AdminRoute";

export default function AdminCustomersPage() {
    return <AdminLayout><ContactsView /></AdminLayout>;
}