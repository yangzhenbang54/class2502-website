"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { updateOwnProfile } from "@/lib/actions/profile";
import type { ActionResult } from "@/types/api";
import type { ProfileData } from "@/types/api";

export function ProfileForm({ profile }: { profile: ProfileData | null }) {
  const [state, action, pending] = useActionState<ActionResult<void>, FormData>(updateOwnProfile, null as unknown as ActionResult<void>);

  return (
    <Card>
      <CardHeader><CardTitle>编辑资料</CardTitle></CardHeader>
      <CardContent>
        <form action={action} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">昵称</label><Input name="nickname" defaultValue={profile?.nickname ?? ""} maxLength={100} disabled={pending} /></div>
            <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">家乡</label><Input name="hometown" defaultValue={profile?.hometown ?? ""} maxLength={100} disabled={pending} /></div>
          </div>
          <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">手机号</label><Input name="phone" defaultValue={profile?.phone ?? ""} maxLength={20} disabled={pending} /></div>
          <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">个人简介</label><textarea name="bio" defaultValue={profile?.bio ?? ""} rows={3} maxLength={500} className="min-h-[80px] w-full rounded-[10px] border border-input bg-card px-4 py-3 text-sm" disabled={pending} /></div>
          <div className="flex flex-col gap-1.5"><label className="text-sm font-medium">爱好</label><Input name="hobbies" defaultValue={(profile?.hobbies ?? []).join("、")} placeholder="逗号分隔，如: 篮球、编程" disabled={pending} /></div>
          {state?.success === false && <p className="text-sm text-destructive">{state.error.message}</p>}
          {state?.success && <p className="text-sm text-green-700">保存成功</p>}
          <Button type="submit" disabled={pending}>{pending ? "保存中..." : "保存修改"}</Button>
        </form>
      </CardContent>
    </Card>
  );
}
