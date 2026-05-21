import { redirect } from "next/navigation";
import { getCurrentTenant } from "../lib/tenant";

export default async function Index() {
  const tenant = await getCurrentTenant();
  if (!tenant) redirect("/onboarding");
  redirect(`/fleet?tenant=${tenant.slug}&region=${tenant.preferredRegion}`);
}
