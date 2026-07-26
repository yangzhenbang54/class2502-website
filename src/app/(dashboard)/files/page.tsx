import { getCurrentUser } from "@/lib/auth";
import { getFiles } from "@/lib/queries/files";
import { FileQuerySchema } from "@/lib/validations/files";
import { FileList } from "@/components/features/files/file-list";
import { FileFilters } from "@/components/features/files/file-filters";
import { FilePagination } from "@/components/features/files/file-pagination";
import { FileUploadDialog } from "@/components/features/files/file-upload-dialog";

interface Props { searchParams: Promise<Record<string, string | string[] | undefined>>; }

export default async function FilesPage({ searchParams }: Props) {
  const user = await getCurrentUser();
  const raw = await searchParams;

  const params = FileQuerySchema.parse({ page: raw["page"], pageSize: raw["pageSize"], q: raw["q"], type: raw["type"], folder: raw["folder"] });
  const { items, total, page, totalPages } = await getFiles(params);
  const canUpload = user?.role === "class_committee" || user?.role === "admin";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">文件中心</h1>
          <p className="mt-1 text-sm text-muted-foreground">共 {total} 个文件</p>
        </div>
        {canUpload && <FileUploadDialog />}
      </div>
      <FileFilters />
      <FileList files={items} userRole={user?.role} userId={user?.id} />
      <FilePagination page={page} totalPages={totalPages} total={total} />
    </div>
  );
}
