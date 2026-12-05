import { NextResponse } from "next/server";
import { createSocialProfile, getSessionAccountId, listCircles, listProfiles } from "@/lib/social";
import { validAvatarUrl } from "@/lib/media";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ profiles: await listProfiles() });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.name !== "string" || body.name.trim().length < 2) {
    return NextResponse.json({ error: "The profile must have a name." }, { status: 400 });
  }
  const kind = body.kind === "meta" ? "meta" : "individual";
  const allowedContexts = kind === "meta" ? ["Family", "Couple", "Group"] : ["Professional", "Personal", "Political", "Dating"];
  if (typeof body.category !== "string" || !allowedContexts.includes(body.category)) {
    return NextResponse.json({ error: `Choose a valid ${kind === "meta" ? "meta-profile type" : "profile context"}.` }, { status: 400 });
  }
  const allowedFilters = ["forbidden", "commercial", "sexual", "shocking", "aggressive"];
  const contentFilters = Array.isArray(body.contentFilters) ? body.contentFilters.filter((filter: unknown): filter is string => typeof filter === "string" && allowedFilters.includes(filter)) : [];
  if (body.avatarUrl != null && !validAvatarUrl(body.avatarUrl)) return NextResponse.json({ error: "Choose a valid uploaded profile photo." }, { status: 400 });
  const dynamicLocationEnabled = body.dynamicLocationEnabled === true;
  const dynamicLocationCircleId = typeof body.dynamicLocationCircleId === "string" ? body.dynamicLocationCircleId : "";
  if (dynamicLocationEnabled && (!dynamicLocationCircleId || !(await listCircles()).some((circle) => circle.id === dynamicLocationCircleId))) {
    return NextResponse.json({ error: "Choose one of your Circles for dynamic location." }, { status: 400 });
  }
  const accountId = process.env.DATABASE_URL ? await getSessionAccountId() : undefined;
  if (process.env.DATABASE_URL && !accountId) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
  const profile = await createSocialProfile({
    accountId: accountId ?? undefined,
    name: body.name,
    kind,
    category: body.category,
    relationship: kind === "meta" && body.category === "Couple" ? "For friends" : undefined,
    bio: typeof body.bio === "string" ? body.bio : "",
    visibility: typeof body.visibility === "string" ? body.visibility : "all",
    socialDistance: Number(body.socialDistance) || 0,
    anonymous: Boolean(body.anonymous),
    contentFilters,
    locationLabel: typeof body.locationLabel === "string" ? body.locationLabel : "",
    dynamicLocationEnabled,
    dynamicLocationCircleId,
    members: Array.isArray(body.members) ? body.members.filter((member: unknown): member is string => typeof member === "string") : [],
    avatarUrl: typeof body.avatarUrl === "string" ? body.avatarUrl : null
  });
  return NextResponse.json({ profile }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The profile could not be created.";
    return NextResponse.json({ error: message }, { status: message.includes("already in use") ? 409 : 400 });
  }
}