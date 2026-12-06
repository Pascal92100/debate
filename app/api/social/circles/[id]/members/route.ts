import { NextResponse } from "next/server";
import { searchDiscoverableProfiles } from "@/lib/meta-profile-invitations";
import { addOwnCircleMember, listCircles, listProfilesCached, listOwnCircleMembers, removeOwnCircleMember } from "@/lib/social";

export const runtime = "nodejs";

async function findCandidates(circleId: string, query: string) {
  const members = await listOwnCircleMembers(circleId);
  if (!members) return null;
  const circle = (await listCircles()).find((item) => item.id === circleId);
  if (!circle) return null;
  const profiles = await listProfilesCached();
  const owner = profiles.find((profile) => profile.id === circle.ownerProfileId);
  if (!owner) return null;
  const results = await searchDiscoverableProfiles(query, "individual", owner.id);
  const ownProfiles = profiles.filter((profile) => profile.kind === "individual" && profile.accountId === owner.accountId && `${profile.name} ${profile.bio}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return [...ownProfiles, ...results].filter((profile, index, all) => all.findIndex((candidate) => candidate.id === profile.id) === index && !members.some((member) => member.id === profile.id));
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const members = await listOwnCircleMembers(id);
  if (!members) return NextResponse.json({ error: "Circle not found or not owned by this account." }, { status: 404 });
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (!query) return NextResponse.json({ members });
  if (query.length < 2 || query.length > 120) return NextResponse.json({ profiles: [] });
  const candidates = await findCandidates(id, query);
  if (!candidates) return NextResponse.json({ error: "Circle not found or not owned by this account." }, { status: 404 });
  return NextResponse.json({ profiles: candidates.map(({ id: profileId, name, category, avatar, avatarUrl }) => ({ id: profileId, name, category, avatar, avatarUrl })) });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (!body || typeof body.profileId !== "string" || typeof body.query !== "string" || body.query.trim().length < 2 || body.query.trim().length > 120) return NextResponse.json({ error: "Search for a profile before adding it." }, { status: 400 });
  const candidates = await findCandidates(id, body.query.trim());
  if (!candidates?.some((profile) => profile.id === body.profileId)) return NextResponse.json({ error: "This profile is not available for this Circle." }, { status: 403 });
  const added = await addOwnCircleMember(id, body.profileId);
  if (!added) return NextResponse.json({ error: "This profile could not be added to the Circle." }, { status: 403 });
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (!body || typeof body.profileId !== "string") return NextResponse.json({ error: "Choose a profile to remove." }, { status: 400 });
  const removed = await removeOwnCircleMember(id, body.profileId);
  if (!removed) return NextResponse.json({ error: "Member not found or not removable." }, { status: 404 });
  return NextResponse.json({ success: true });
}
