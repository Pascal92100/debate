"use client";

import { ReactNode, useState } from "react";
import { useRouter } from "next/navigation";
import { EntityAvatar } from "@/components/avatar-picker";
import { AvatarPicker } from "@/components/avatar-picker";

export function ProfileAvatarEditor({ profileId, profileName, initialAvatarUrl, children }: { profileId: string; profileName: string; initialAvatarUrl?: string | null; children?: ReactNode }) {
  const router = useRouter();
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl ?? null);
  const [error, setError] = useState("");

  async function save(nextUrl: string | null) {
    const previousUrl = avatarUrl;
    setAvatarUrl(nextUrl);
    setError("");
    const response = await fetch(`/api/social/profiles/${encodeURIComponent(profileId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatarUrl: nextUrl })
    }).catch(() => null);
    const result = await response?.json().catch(() => null);
    if (!response?.ok) {
      setAvatarUrl(previousUrl);
      setError(result?.error || "The profile photo could not be saved.");
    } else router.refresh();
  }

  const publicHref = `/circle/profiles/${encodeURIComponent(profileId)}?view=public&from=${encodeURIComponent(profileId)}&returnTo=${encodeURIComponent(`/circle/profiles/${profileId}`)}`;
  return <div className="profile-avatar-editor"><EntityAvatar className="social-avatar social-avatar-large profile-live-avatar" name={profileName} avatarUrl={avatarUrl} href={publicHref} /><div className="profile-avatar-details">{children}<AvatarPicker profileId={profileId} value={avatarUrl} onChange={(url) => void save(url)} showPreview={false} />{error && <span className="form-error" role="alert">{error}</span>}</div></div>;
}