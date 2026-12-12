import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { aiParse, heuristicParse } from "@/lib/parse-po";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BYTES = 10 * 1024 * 1024;

export function POST(request: Request) {
  return handle(request, async () => {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "Attach a PDF file" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "PDF is larger than 10 MB" }, { status: 413 });
    }

    const pdfParse = (await import("pdf-parse/lib/pdf-parse.js")).default;
    let text: string;
    try {
      text = (await pdfParse(Buffer.from(await file.arrayBuffer()))).text;
    } catch {
      return NextResponse.json({ error: "Could not read that PDF" }, { status: 422 });
    }

    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (apiKey) {
      try {
        return NextResponse.json({ source: "openai", parsed: await aiParse(text, apiKey) });
      } catch (error) {
        console.error("OpenAI parse failed, falling back", error);
      }
    }
    return NextResponse.json({ source: "heuristic", parsed: heuristicParse(text) });
  });
}
