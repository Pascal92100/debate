import { NextResponse } from "next/server";
import { database, isPersistentStore } from "@/lib/debates";
import { getSessionAccountId } from "@/lib/auth";
import { getPublicProfileView } from "@/lib/public-profile";
import { followDemoProfileInCircle, listCircles, listProfiles } from "@/lib/social";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (typeof body?.profileId !== "string" || typeof body?.circleId !== "string") return NextResponse.json({ error: "Choose a profile and a Circle." }, { status: 400 });
  const persistent = await isPersistentStore();
  const accountId = persistent ? await getSessionAccountId() : "account-demo";
  if (!accountId) return NextResponse.json({ error: "Sign in to follow a profile." }, { status: 401 });
  const [profiles, circles] = await Promise.all([listProfiles(), listCircles()]);
  const viewer = profiles.find((profile) => profile.id === body.profileId && profile.accountId === accountId && profile.kind === "individual");
  const circle = circles.find((item) => item.id === body.circleId && item.ownerProfileId === viewer?.id);
  if (!viewer || !circle || viewer.id === id) return NextResponse.json({ error: "Choose one of your profiles and its Circle." }, { status: 403 });
  const isOwnTarget = profiles.some((profile) => profile.id === id && profile.accountId === accountId);
  const target = await getPublicProfileView(id, false, isOwnTarget, viewer.id, true);
  if (!target || target.profile.kind !== "individual") return NextResponse.json({ error: "This profile is not available to the selected profile." }, { status: 404 });
  const sql = persistent ? database() : null;
  if (!sql) {
    const added = followDemoProfileInCircle(circle.id, viewer.id, id);
    if (!added) return NextResponse.json({ error: "This profile could not be added to the Circle." }, { status: 403 });
    return NextResponse.json({ success: true });
  }
  await sql.transaction([
    sql`INSERT INTO profile_follows (follower_profile_id, followed_profile_id, status) VALUES (${viewer.id}, ${id}, 'active') ON CONFLICT (follower_profile_id, followed_profile_id) DO UPDATE SET status = 'active'`,
    sql`INSERT INTO circle_members (circle_id, profile_id, role, status) VALUES (${circle.id}, ${id}, 'member', 'active') ON CONFLICT (circle_id, profile_id) DO UPDATE SET status = 'active'`
  ]);
  return NextResponse.json({ success: true });
}