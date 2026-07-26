"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { prepareResourceAccess } from "@/lib/actions/resources";

export function DownloadButton({ resourceId }: { resourceId: string }) {
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    setLoading(true);
    const result = await prepareResourceAccess(resourceId);
    if (result.success) {
      if (result.data.type === "storage") {
        window.open(result.data.signedUrl, "_blank");
      }
    }
    setLoading(false);
  };

  return (
    <Button onClick={handleDownload} disabled={loading}>
      <Download className="mr-1.5 h-4 w-4" strokeWidth={1.5} />
      {loading ? "准备中..." : "下载"}
    </Button>
  );
}
