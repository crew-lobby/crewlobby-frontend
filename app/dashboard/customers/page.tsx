import { CustomersList } from "@/features/customers/components/customers-list";

export default function CustomersPage() {
  return (
    <main className="flex min-h-full w-full flex-1 px-5 py-8 md:px-8 lg:px-10">
      <CustomersList />
    </main>
  );
}
