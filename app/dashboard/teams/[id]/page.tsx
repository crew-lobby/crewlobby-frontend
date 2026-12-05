import { TeamDetail } from "@/features/teams/components/team-detail";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function TeamDetailPage({ params }: PageProps) {
  const { id } = await params;

  return (
    <main className="flex min-h-full w-full flex-1 px-5 py-8 md:px-8 lg:px-10">
      <TeamDetail teamId={id} />
    </main>
  );
}
