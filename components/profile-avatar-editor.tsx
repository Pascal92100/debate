"use client";

import { ReactNode, useState } from "react";
import { useRouter } from "next/navigation";
import { EditableAvatar } from "@/components/avatar-picker";

export function ProfileAvatarEditor({ profileId, profileName, initialAvatarUrl, children }: { profileId: string; profileName: string; initialAvatarUrl?: string | null; children?: ReactNode }) {
  const router = useRouter();
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl ?? null);

  async function save(nextUrl: string) {
    const response = await fetch(`/api/social/profiles/${encodeURIComponent(profileId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatarUrl: nextUrl })
    }).catch(() => null);
    const result = await response?.json().catch(() => null);
    if (!response?.ok) throw new Error(result?.error || "The profile photo could not be saved.");
    setAvatarUrl(nextUrl);
    router.refresh();
  }

  return <div className="profile-avatar-editor"><EditableAvatar profileId={profileId} name={profileName} avatarUrl={avatarUrl} className="social-avatar social-avatar-large profile-live-avatar" onChange={save}>{children}</EditableAvatar></div>;
}