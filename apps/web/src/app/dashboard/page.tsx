import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { DashboardShell } from "@/components/dashboard-shell";

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const params = await searchParams;
  const onboard = params.onboard === "1";

  return (
    <DashboardShell
      userName={session.user.name}
      userImage={session.user.image}
      onboard={onboard}
    />
  );
}
