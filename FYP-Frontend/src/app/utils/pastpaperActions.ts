// src/utils/pastpaperActions.ts

/**
 * VIEW — opens PDF in Google Docs Viewer (renders in browser, no download prompt).
 * Works for any URL including Cloudinary raw files.
 */
export function viewPdf(fileUrl: string): void {
  if (!fileUrl) return;
  const viewerUrl = `https://docs.google.com/viewer?url=${encodeURIComponent(fileUrl)}&embedded=false`;
  window.open(viewerUrl, "_blank", "noopener,noreferrer");
}
 
/**
 * DOWNLOAD — appends fl_attachment to the Cloudinary URL.
 * This is identical to how PDFUpload.tsx forces a file download.
 */
export async function downloadPdf(fileUrl: string, fileName: string): Promise<void> {
  if (!fileUrl) return;
 
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
 
  const downloadUrl = fileUrl.includes("cloudinary.com")
    ? fileUrl.replace("/raw/upload/", `/raw/upload/fl_attachment:${safeName}/`)
    : fileUrl;
 
  const a = document.createElement("a");
  a.href = downloadUrl;
  a.download = safeName;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
/**
 * Returns the file name from a URL.
 * e.g. "https://res.cloudinary.com/.../past_paper_2023.pdf" → "past_paper_2023.pdf"
 */
export function fileNameFromUrl(url: string): string {
  if (!url) return "past-paper.pdf";
  return decodeURIComponent(url.split("/").pop()?.split("?")[0] ?? "past-paper.pdf");
}