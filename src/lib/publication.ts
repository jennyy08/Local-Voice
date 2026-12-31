// The previous endpoint returned moderation results without creating a document.
export function publishedReportId(status: number, data: unknown): string {
  if (data && typeof data === "object") {
    if (status === 201 && "reportId" in data && typeof data.reportId === "string" && data.reportId.trim()) {
      return data.reportId;
    }
    if (status === 200 && "flagged" in data && typeof data.flagged === "boolean") {
      throw new Error("Posting is temporarily unavailable. The server checked your draft but didn’t save it. Your draft is still here.");
    }
    if (status >= 400 && "error" in data && typeof data.error === "string" && data.error.trim()) {
      throw new Error(data.error);
    }
  }
  throw new Error("We couldn’t verify the post. Check Community Reports before trying again.");
}
