import { NextResponse } from "next/server";
import { deleteOwnProfile, updateOwnProfileAvatar } from "@/lib/social";
import { validAvatarUrl } from "@/lib/media";

export const runtime = "nodejs";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  if (!body || (body.avatarUrl !== null && !validAvatarUrl(body.avatarUrl))) return NextResponse.json({ error: "Choose a valid uploaded profile photo." }, { status: 400 });
  const updated = await updateOwnProfileAvatar(id, body.avatarUrl);
  if (!updated) return NextResponse.json({ error: "Profile not found or not owned by this account." }, { status: 404 });
  return NextResponse.json({ success: true, avatarUrl: body.avatarUrl });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const deleted = await deleteOwnProfile(id);
  if (!deleted) return NextResponse.json({ error: "Profile not found or not owned by this account." }, { status: 404 });
  return NextResponse.json({ success: true });
}