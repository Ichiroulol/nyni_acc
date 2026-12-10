"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MessagesShell } from "@/components/messages-shell";

function MessagesContent() {
  const searchParams = useSearchParams();
  const thread = searchParams.get("thread") ?? undefined;
  return <MessagesShell initialThreadId={thread} />;
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#4A525D]">Loading messages…</div>}>
      <MessagesContent />
    </Suspense>
  );
}
