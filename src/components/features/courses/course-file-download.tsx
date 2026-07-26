"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { getSignedDownloadUrl } from "@/lib/actions/files";

export function CourseFileDownload({ storagePath }: { storagePath: string }) {
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    setLoading(true);
    try {
      const result = await getSignedDownloadUrl("course-files", storagePath);
      if (result.success) {
        window.open(result.data.signedUrl, "_blank");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <button onClick={handleDownload} disabled={loading} className="text-primary hover:underline disabled:opacity-50">
      <Download className="h-4 w-4" strokeWidth={1.5} />
    </button>
  );
}
