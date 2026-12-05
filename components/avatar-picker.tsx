"use client";

import { ChangeEvent, useRef, useState } from "react";

export function EntityAvatar({ name, avatarUrl, className, fallback }: { name: string; avatarUrl?: string | null; className: string; fallback?: string }) {
  return <span className={className}>{avatarUrl ? <img src={avatarUrl} alt={`${name} photo`} /> : fallback ?? name.slice(0, 2).toUpperCase()}</span>;
}

export function AvatarPicker({ profileId, value, onChange, label = "Profile photo" }: { profileId: string; value?: string | null; onChange: (url: string | null) => void; label?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }
    setBusy(true);
    setError("");
    const form = new FormData();
    form.set("file", file);
    form.set("profileId", profileId);
    const response = await fetch("/api/media", { method: "POST", body: form }).catch(() => null);
    const result = await response?.json().catch(() => null);
    if (!response?.ok || typeof result?.media?.url !== "string") {
      setError(result?.error || "The profile photo could not be uploaded.");
      setBusy(false);
      return;
    }
    onChange(result.media.url);
    setBusy(false);
  }

  return <div className="avatar-picker">
    <input ref={inputRef} className="avatar-picker-input" type="file" accept="image/*" onChange={upload} />
    <div className="avatar-picker-preview" aria-label={label}>{value ? <img src={value} alt={label} /> : <span aria-hidden="true">＋</span>}</div>
    <div className="avatar-picker-actions"><button className="button-secondary" type="button" disabled={busy || !profileId} onClick={() => inputRef.current?.click()}>{busy ? "Uploading…" : value ? "Change photo" : "Add photo"}</button>{value && <button className="text-action" type="button" disabled={busy} onClick={() => { onChange(null); setError(""); }}>Remove</button>}</div>
    {error && <span className="form-error" role="alert">{error}</span>}
  </div>;
}
