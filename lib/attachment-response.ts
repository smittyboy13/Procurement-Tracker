import { NextResponse } from "next/server";

export function attachmentDownloadResponse(file: {
  fileName: string;
  contentType: string;
  data: Buffer;
}): NextResponse {
  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      "content-type": file.contentType,
      "content-disposition": `attachment; filename="${file.fileName.replace(/"/g, "")}"`,
      "cache-control": "private, no-store",
    },
  });
}