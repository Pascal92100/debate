"use client";

import { useState } from "react";
import { AvatarPicker } from "@/components/avatar-picker";

export function ProfileAvatarEditor({ profileId, initialAvatarUrl }: { profileId: string; initialAvatarUrl?: string | null }) {
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl ?? null);
  const [error, setError] = useState("");

  async function save(nextUrl: string | null) {
    setAvatarUrl(nextUrl);
    setError("");
    const response = await fetch(`/api/social/profiles/${encodeURIComponent(profileId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatarUrl: nextUrl })
    }).catch(() => null);
    const result = await response?.json().catch(() => null);
    if (!response?.ok) {
      setAvatarUrl(initialAvatarUrl ?? null);
      setError(result?.error || "The profile photo could not be saved.");
    }
  }

  return <div className="profile-avatar-editor"><AvatarPicker profileId={profileId} value={avatarUrl} onChange={(url) => void save(url)} />{error && <span className="form-error" role="alert">{error}</span>}</div>;
}