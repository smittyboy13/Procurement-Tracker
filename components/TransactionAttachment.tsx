"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { errorMessage } from "@/lib/client-api";
import { CARD_ATTACHMENT_MAX_BYTES } from "@/lib/card-attachment";
import type { AttachmentMeta } from "@/lib/types";

type Kind = "po" | "card";

export function TransactionAttachment({
  projectId,
  kind,
  recordId,
  attachment,
  busy,
  onBusyChange,
}: {
  projectId: string;
  kind: Kind;
  recordId: string;
  attachment: AttachmentMeta | null;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
}) {
  const router = useRouter();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const base =
    kind === "po"
      ? `/api/projects/${projectId}/purchase-orders/${recordId}/attachment`
      : `/api/projects/${projectId}/card-purchases/${recordId}/attachment`;

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > CARD_ATTACHMENT_MAX_BYTES) {
      setError("Attachment must be 10 MB or smaller");
      return;
    }
    setError(null);
    onBusyChange(true);
    try {
      const body = new FormData();
      body.append("attachment", file);
      const response = await fetch(base, { method: "POST", body });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? `Upload failed (${response.status})`);
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      onBusyChange(false);
    }
  }

  return (
    <div className="transaction-attachment">
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        className="sr-only"
        accept="image/*,application/pdf,.pdf"
        onChange={(e) => {
          void onFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {attachment ? (
        <p className="small-text">
          <a className="link-button" href={base} download={attachment.fileName}>
            {attachment.fileName}
          </a>
        </p>
      ) : null}
      <button
        type="button"
        className="button secondary small"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
      >
        {attachment ? "Replace attachment" : "Add attachment"}
      </button>
      {error ? <p className="error small-text">{error}</p> : null}
    </div>
  );
}