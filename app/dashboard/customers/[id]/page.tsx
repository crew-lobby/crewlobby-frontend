import { CustomerDetail } from "@/features/customers/components/customer-detail";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function CustomerDetailPage({ params }: PageProps) {
  const { id } = await params;

  return (
    <main className="flex min-h-full w-full flex-1 px-5 py-8 md:px-8 lg:px-10">
      <CustomerDetail customerId={id} />
    </main>
  );
}
