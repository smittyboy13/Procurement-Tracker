import { NextResponse } from "next/server";
import { type RouteContext, handle, notFound } from "@/lib/api";
import { getStore } from "@/lib/db";
import { ParseCardBodyError, parseCardPurchaseBody } from "@/lib/parse-card-purchase-body";

export const dynamic = "force-dynamic";

type Ctx = RouteContext<{ id: string }>;

export function GET(_request: Request, { params }: Ctx) {
  return handle(async () => {
    const { id } = await params;
    if (!(await getStore().getProject(id))) return notFound("Project not found");
    return NextResponse.json(await getStore().listCardPurchases(id));
  });
}

export function POST(request: Request, { params }: Ctx) {
  return handle(async () => {
    const { id } = await params;
    let parsed;
    try {
      parsed = await parseCardPurchaseBody(request);
    } catch (e) {
      if (e instanceof ParseCardBodyError) {
        return NextResponse.json({ error: e.message }, { status: e.status });
      }
      throw e;
    }
    return NextResponse.json(
      await getStore().createCardPurchase(id, parsed.input, parsed.attachment ?? undefined),
      { status: 201 },
    );
  });
}
