import { notFound } from "next/navigation";
import { CardPurchaseList } from "@/components/CardPurchaseList";
import { NewCardPurchaseForm } from "@/components/NewCardPurchaseForm";
import { NewPoForm } from "@/components/NewPoForm";
import { MaterialsBudgetForm } from "@/components/MaterialsBudgetForm";
import { ProjectBudgetSummary } from "@/components/ProjectBudgetSummary";
import { ProjectHeader } from "@/components/ProjectHeader";
import { PurchaseOrderList } from "@/components/PurchaseOrderList";
import { ReceiveCardItemsForm } from "@/components/ReceiveCardItemsForm";
import { ReceiveItemsForm } from "@/components/ReceiveItemsForm";
import { requireViewer } from "@/lib/auth";
import { getStore } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireViewer();
  const { id } = await params;
  const store = getStore();
  const summary = await store.getProjectSummary(id);
  if (!summary) notFound();
  const [pos, cards] = await Promise.all([store.listPurchaseOrders(id), store.listCardPurchases(id)]);

  return (
    <>
      <ProjectHeader id={id} name={summary.project.name} active="po" />
      <section className="card">
        <ProjectBudgetSummary summary={summary} laborHref={`/projects/${id}/labor`} />
        <MaterialsBudgetForm projectId={id} budget={summary.budget} materialsTax={summary.materialsTax} />
      </section>

      <div className="purchase-columns">
        <NewPoForm projectId={id} />
        <div className="stack">
          <ReceiveItemsForm projectId={id} purchaseOrders={pos} />
          <ReceiveCardItemsForm projectId={id} cardPurchases={cards} />
          <NewCardPurchaseForm projectId={id} />
        </div>
      </div>

      <h2>Purchase orders</h2>
      <PurchaseOrderList projectId={id} purchaseOrders={pos} />

      <h2>Card purchases</h2>
      <CardPurchaseList projectId={id} purchases={cards} />
    </>
  );
}
