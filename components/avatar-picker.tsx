"use client";

import { ChangeEvent, useRef, useState } from "react";
import Link from "next/link";

export function EntityAvatar({ name, avatarUrl, className, fallback, href, title }: { name: string; avatarUrl?: string | null; className: string; fallback?: string; href?: string; title?: string }) {
  const content = <>{avatarUrl ? <img src={avatarUrl} alt={`${name} photo`} /> : fallback ?? name.slice(0, 2).toUpperCase()}</>;
  return href ? <Link className={`${className} entity-avatar-link`} href={href} aria-label={`View ${name}'s public profile`} title={title ?? `View ${name}'s public profile`}>{content}</Link> : <span className={className}>{content}</span>;
}

export function AvatarPicker({ profileId, value, onChange, label = "Profile photo", showPreview = true }: { profileId: string; value?: string | null; onChange: (url: string | null) => void; label?: string; showPreview?: boolean }) {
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
    {showPreview && <div className="avatar-picker-preview" aria-label={label}>{value ? <img src={value} alt={label} /> : <span aria-hidden="true">＋</span>}</div>}
    <div className="avatar-picker-actions"><button className="button-secondary" type="button" disabled={busy || !profileId} onClick={() => inputRef.current?.click()}>{busy ? "Uploading…" : value ? "Change photo" : "Add photo"}</button>{value && <button className="text-action" type="button" disabled={busy} onClick={() => { onChange(null); setError(""); }}>Remove</button>}</div>
    {error && <span className="form-error" role="alert">{error}</span>}
  </div>;
}
