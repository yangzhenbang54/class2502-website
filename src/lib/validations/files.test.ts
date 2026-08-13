import { describe, expect, it } from "vitest";
import {
  UploadFileSchema,
  isAllowedMime,
  isBannedExtension,
  safeStorageExtension,
  sanitizeFileName,
} from "./files";

describe("file validation", () => {
  it("blocks executable extensions and accepts a PDF MIME type", () => {
    expect(isBannedExtension("report.exe")).toBe(true);
    expect(isBannedExtension("report.pdf")).toBe(false);
    expect(isAllowedMime("application/pdf")).toBe(true);
    expect(isAllowedMime("application/javascript")).toBe(false);
  });

  it("removes traversal and invalid characters from a display file name", () => {
    expect(sanitizeFileName("../ report?.pdf")).toBe("_report.pdf");
    expect(safeStorageExtension("作业.PDF")).toBe("pdf");
  });

  it("rejects uploads above the 50 MB limit", () => {
    expect(
      UploadFileSchema.safeParse({
        fileName: "report.pdf",
        fileSize: 50 * 1024 * 1024 + 1,
        fileType: "application/pdf",
      }).success
    ).toBe(false);
  });
});
