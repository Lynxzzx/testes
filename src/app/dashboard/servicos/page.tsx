import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { ServicesManager, type UserService } from "@/components/services/services-manager";
import { getCurrentUser } from "@/lib/current-user";

export const metadata: Metadata = { title: "Meus serviços" };

export default async function ServicesPage() {
  const user = await getCurrentUser();
  const initialServices: UserService[] = (user.services ?? []).map((s) => ({
    name: s.name,
    price: s.price,
    unit: (s.unit as UserService["unit"]) || "projeto",
    description: s.description ?? "",
  }));

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:py-10">
      <PageHeader
        title="Meus serviços e valores fixos"
        description="Salve quanto você cobra por cada serviço. Na hora de montar uma proposta, a IA já usa seus preços reais."
      />
      <ServicesManager initialServices={initialServices} />
    </div>
  );
}
