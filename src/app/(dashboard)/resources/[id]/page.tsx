import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getResourceById } from "@/lib/queries/resources";
import { ResourceDetailClient } from "./resource-detail-client";

interface Props { params: Promise<{ id: string }>; }

export default async function ResourceDetailPage({ params }: Props) {
  const user = await getCurrentUser();
  const { id } = await params;
  const resource = await getResourceById(id);
  if (!resource) notFound();
  return <ResourceDetailClient resource={resource} currentUserId={user?.id ?? ""} userRole={user?.role ?? "student"} resourceId={id} />;
}
