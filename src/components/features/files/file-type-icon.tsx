import { FileText, FileSpreadsheet, FileImage, FileArchive, File } from "lucide-react";

const MIME_ICONS: Record<string, typeof FileText> = {
  pdf: FileText,
  document: FileText,
  spreadsheet: FileSpreadsheet,
  image: FileImage,
  archive: FileArchive,
};

function getCategory(mime: string): string {
  if (mime.startsWith("image/")) return "image";
  if (mime.includes("pdf")) return "pdf";
  if (mime.includes("spreadsheet") || mime.includes("excel")) return "spreadsheet";
  if (mime.includes("document") || mime.includes("word")) return "document";
  if (mime.includes("zip") || mime.includes("rar") || mime.includes("7z") || mime.includes("compress")) return "archive";
  return "other";
}

export function FileTypeIcon({ mimeType }: { mimeType: string }) {
  const cat = getCategory(mimeType);
  const Icon = MIME_ICONS[cat] ?? File;
  const colors: Record<string, string> = {
    pdf: "text-red-500",
    document: "text-blue-500",
    spreadsheet: "text-green-600",
    image: "text-purple-500",
    archive: "text-amber-600",
    other: "text-muted-foreground",
  };
  return <Icon className={`h-5 w-5 ${colors[cat] ?? colors["other"]}`} strokeWidth={1.5} />;
}
