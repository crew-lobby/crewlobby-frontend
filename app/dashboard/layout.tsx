import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AuthGuard } from "@/features/auth/components/auth-guard";
import { RequireOrganization } from "@/features/auth/components/require-organization";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AuthGuard>
      <RequireOrganization>
        <div className="[--header-height:calc(--spacing(14))]">
          <SidebarProvider className="flex flex-col">
            <SiteHeader />

            <div className="flex flex-1">
              <AppSidebar />
              <SidebarInset className="min-w-0">{children}</SidebarInset>
            </div>
          </SidebarProvider>
        </div>
      </RequireOrganization>
    </AuthGuard>
  );
}