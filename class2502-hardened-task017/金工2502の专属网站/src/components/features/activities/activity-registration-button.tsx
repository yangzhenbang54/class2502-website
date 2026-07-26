"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { joinActivity, leaveActivity } from "@/lib/actions/activities";

interface Props {
  activityId: string;
  membership: { id: string; status: string } | null;
  status: string;
  isFull: boolean;
}

export function ActivityRegistrationButton({ activityId, membership, status, isFull }: Props) {
  const [pending, setPending] = useState(false);

  if (status === "draft" || status === "ended" || status === "cancelled") return null;
  if (membership?.status === "cancelled") {
    // Allow re-registration
  }

  const isRegistered = membership && membership.status !== "cancelled";

  const handleJoin = async () => { setPending(true); await joinActivity(activityId); setPending(false); };
  const handleLeave = async () => { if (confirm("确定要取消报名吗？")) { setPending(true); await leaveActivity(activityId); setPending(false); } };

  if (isRegistered) {
    return <Button variant="outline" onClick={handleLeave} disabled={pending}>{pending ? "处理中..." : "取消报名"}</Button>;
  }
  if (isFull) {
    return <Button disabled>名额已满</Button>;
  }
  return <Button onClick={handleJoin} disabled={pending}>{pending ? "报名中..." : "立即报名"}</Button>;
}
