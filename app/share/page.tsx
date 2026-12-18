import { ShareGateForm } from "@/components/ShareGateForm";
import { shareAccessEnabled } from "@/lib/share-access";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export default function SharePage() {
  if (!shareAccessEnabled()) {
    notFound();
  }
  return (
    <div className="share-gate-wrap">
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <ShareGateForm />
      </Suspense>
    </div>
  );
}