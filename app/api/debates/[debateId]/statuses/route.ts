import { NextResponse } from "next/server";
import { getSessionAccountId } from "@/lib/auth";
import { forkDebateFromArgument, isPersistentStore, toggleDebateStatus } from "@/lib/debates";
import { listProfiles } from "@/lib/social";

export const runtime = "nodejs";

const allowed = new Set(["🛑", "🆕", "✏️", "⏳", "☑️", "🚧"]);

export async function POST(request: Request, { params }: { params: Promise<{ debateId: string }> }) {
  const { debateId } = await params;
  const body = await request.json().catch(() => null);
  if (!body || typeof body.argumentId !== "string" || typeof body.status !== "string" || !allowed.has(body.status)) return NextResponse.json({ error: "Invalid argument status." }, { status: 400 });
  const persistent = await isPersistentStore();
  const accountId = persistent ? await getSessionAccountId() : "account-demo";
  if (!accountId) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const profile = (await listProfiles()).find((item) => item.kind === "individual" && item.accountId === accountId && (typeof body.profileId !== "string" || item.id === body.profileId));
  if (!profile) return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  const result = await toggleDebateStatus(debateId, body.argumentId, profile.id, body.status);
  if (!result) return NextResponse.json({ error: "This argument is locked or unavailable." }, { status: 409 });
  const selected = result.selected.includes("🆕");
  if (body.status === "🆕" && selected) {
    const fork = await forkDebateFromArgument(debateId, body.argumentId, profile.id);
    if (!fork) return NextResponse.json({ error: "The new debate could not be created." }, { status: 400 });
    return NextResponse.json({ ...result, forkDebateId: fork.id });
  }
  return NextResponse.json(result);
}