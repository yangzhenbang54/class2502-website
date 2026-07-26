import { notFound } from "next/navigation"; import { getCurrentUser } from "@/lib/auth"; import { getResourceById, getResourceFileOptions } from "@/lib/queries/resources"; import { ResourceForm } from "@/components/features/resources/resource-form"; import { Card, CardContent } from "@/components/ui/card";
interface Props { params: Promise<{ id: string }>; }
export default async function EditResourcePage({ params }: Props) {
  const user = await getCurrentUser(); const { id } = await params;
  if (!user || (user.role !== "class_committee" && user.role !== "admin")) return <div className="mx-auto max-w-2xl space-y-6"><h1 className="text-2xl font-semibold">编辑资源</h1><Card><CardContent className="py-12 text-center"><p className="text-muted-foreground">仅班委和管理员可以编辑资源</p></CardContent></Card></div>;
  const resource = await getResourceById(id); if (!resource) notFound();
  if (user.role !== "admin" && resource.uploaded_by !== user.id) return <div className="mx-auto max-w-2xl space-y-6"><h1 className="text-2xl font-semibold">编辑资源</h1><Card><CardContent className="py-12 text-center"><p className="text-muted-foreground">只能编辑自己上传的资源</p></CardContent></Card></div>;
  const fileOptions = await getResourceFileOptions();
  return <div className="mx-auto max-w-2xl space-y-6"><h1 className="text-2xl font-semibold">编辑资源</h1><ResourceForm resource={resource} fileOptions={fileOptions} /></div>;
}
