import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getActivityById } from "@/lib/queries/activities";
import { ActivityForm } from "@/components/features/activities/activity-form";
import { Card, CardContent } from "@/components/ui/card";

interface Props { params: Promise<{ id: string }>; }

export default async function EditActivityPage({ params }: Props) {
  const user = await getCurrentUser();
  const { id } = await params;
  if (!user || (user.role !== "class_committee" && user.role !== "admin")) {
    return <div className="mx-auto max-w-2xl space-y-6"><h1 className="text-2xl font-semibold">编辑活动</h1><Card><CardContent className="py-12 text-center"><p className="text-muted-foreground">仅班委和管理员可以编辑活动</p></CardContent></Card></div>;
  }
  const activity = await getActivityById(id);
  if (!activity) notFound();
  if (user.role !== "admin" && activity.organizer_id !== user.id) {
    return <div className="mx-auto max-w-2xl space-y-6"><h1 className="text-2xl font-semibold">编辑活动</h1><Card><CardContent className="py-12 text-center"><p className="text-muted-foreground">您只能编辑自己创建的活动</p></CardContent></Card></div>;
  }
  return <div className="mx-auto max-w-2xl space-y-6"><h1 className="text-2xl font-semibold">编辑活动</h1><ActivityForm activity={activity} /></div>;
}
