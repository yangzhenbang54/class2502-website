import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil, MapPin, Clock, Users } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getActivityById, getCurrentMembership } from "@/lib/queries/activities";
import { ActivityStatusBadge } from "@/components/features/activities/activity-status-badge";
import { ActivityRegistrationButton } from "@/components/features/activities/activity-registration-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Props { params: Promise<{ id: string }>; }

export default async function ActivityDetailPage({ params }: Props) {
  const user = await getCurrentUser();
  const { id } = await params;
  const activity = await getActivityById(id);
  if (!activity) notFound();

  const membership = await getCurrentMembership(id);
  const canEdit = user?.role === "admin" || (user?.role === "class_committee" && activity.organizer_id === user.id);
  const registeredCount = activity.members.filter((m) => m.status !== "cancelled").length;
  const isFull = activity.max_participants != null && registeredCount >= activity.max_participants;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/activities" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" strokeWidth={1.5} />返回活动列表</Link>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <CardTitle className="text-xl">{activity.title}</CardTitle>
            <ActivityStatusBadge status={activity.status} />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" strokeWidth={1.5} />{new Date(activity.start_time).toLocaleDateString("zh-CN")}</span>
            {activity.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" strokeWidth={1.5} />{activity.location}</span>}
            <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" strokeWidth={1.5} />{registeredCount}{activity.max_participants ? `/${activity.max_participants}` : ""}人</span>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {activity.description && <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{activity.description}</p>}

          <div className="flex gap-3">
            <ActivityRegistrationButton activityId={id} membership={membership} status={activity.status} isFull={isFull} />
            {canEdit && (
              <>
                <Button variant="outline" asChild><Link href={`/activities/${id}/edit`}><Pencil className="mr-1.5 h-4 w-4" strokeWidth={1.5} />编辑</Link></Button>
              </>
            )}
          </div>

          {activity.members.length > 0 && (
            <div>
              <h3 className="mb-3 text-sm font-medium">参与成员 ({registeredCount})</h3>
              <div className="flex flex-wrap gap-2">
                {activity.members.filter((m) => m.status !== "cancelled").map((m) => (
                  <div key={m.id} className="flex items-center gap-2 rounded-full bg-[#0F1620] px-3 py-1.5 text-sm">
                    <span className="h-5 w-5 rounded-full bg-white/[0.08] text-[10px] font-medium flex items-center justify-center">{m.student?.name?.charAt(0) ?? "?"}</span>
                    <span>{m.student?.name ?? m.student_id}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
