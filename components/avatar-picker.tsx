"use client";

import { ChangeEvent, MouseEvent, PointerEvent, ReactNode, useEffect, useRef, useState } from "react";
import Link from "next/link";

async function prepareAvatar(file: File): Promise<File> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1024 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image processing is unavailable in this browser.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.8));
    if (!blob || blob.size > 3 * 1024 * 1024) throw new Error("The photo could not be reduced enough to upload.");
    const extension = blob.type === "image/webp" ? "webp" : "png";
    return new File([blob], `avatar.${extension}`, { type: blob.type });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function EntityAvatar({ name, avatarUrl, className, fallback, href, title }: { name: string; avatarUrl?: string | null; className: string; fallback?: string; href?: string; title?: string }) {
  const content = <>{avatarUrl ? <img src={avatarUrl} alt={`${name} photo`} /> : fallback ?? name.slice(0, 2).toUpperCase()}</>;
  return href ? <Link className={`${className} entity-avatar-link`} href={href} aria-label={`View ${name}'s public profile`} title={title ?? `View ${name}'s public profile`}>{content}</Link> : <span className={className}>{content}</span>;
}

const LONG_PRESS_MS = 500;
const MOVE_TOLERANCE_PX = 10;

export function EditableAvatar({ profileId, name, avatarUrl, className, fallback, onChange, children }: { profileId: string; name: string; avatarUrl?: string | null; className: string; fallback?: string; onChange: (url: string) => void | Promise<void>; children?: ReactNode }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressOrigin = useRef<{ x: number; y: number } | null>(null);
  const longPressed = useRef(false);
  const lastPointerType = useRef("mouse");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!menuOpen && !zoomed) return;
    const onPointerDown = (event: globalThis.PointerEvent) => { if (menuOpen && !rootRef.current?.contains(event.target as Node)) setMenuOpen(false); };
    const onKeyDown = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") { setMenuOpen(false); setZoomed(false); } };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => { document.removeEventListener("pointerdown", onPointerDown); document.removeEventListener("keydown", onKeyDown); };
  }, [menuOpen, zoomed]);

  function clearPress() {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = null;
  }

  function choosePhoto() {
    setMenuOpen(false);
    inputRef.current?.click();
  }

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    lastPointerType.current = event.pointerType;
    if (event.pointerType !== "touch") return;
    longPressed.current = false;
    pressOrigin.current = { x: event.clientX, y: event.clientY };
    clearPress();
    pressTimer.current = setTimeout(() => { longPressed.current = true; pressOrigin.current = null; choosePhoto(); }, LONG_PRESS_MS);
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const origin = pressOrigin.current;
    if (!origin || Math.hypot(event.clientX - origin.x, event.clientY - origin.y) <= MOVE_TOLERANCE_PX) return;
    pressOrigin.current = null;
    clearPress();
  }

  function onPointerUp(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== "touch") return;
    clearPress();
    const wasTap = pressOrigin.current !== null && !longPressed.current;
    pressOrigin.current = null;
    if (wasTap && avatarUrl) setZoomed(true);
  }

  function onPointerCancel() {
    clearPress();
    pressOrigin.current = null;
  }

  function onClick(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail > 0 && lastPointerType.current === "touch") return;
    setMenuOpen((open) => !open);
  }

  function onDoubleClick() {
    if (lastPointerType.current === "touch" || !avatarUrl) return;
    setMenuOpen(false);
    setZoomed(true);
  }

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
    try {
      const form = new FormData();
      form.set("file", await prepareAvatar(file));
      form.set("profileId", profileId);
      const response = await fetch("/api/media", { method: "POST", body: form }).catch(() => null);
      const result = await response?.json().catch(() => null);
      if (!response?.ok || typeof result?.media?.url !== "string") throw new Error(result?.error || "The photo could not be uploaded.");
      await onChange(result.media.url);
    } catch (caught) {
      setError(caught instanceof Error && caught.message ? caught.message : "The photo could not be processed. Choose another image.");
    } finally {
      setBusy(false);
    }
  }

  const showSide = Boolean(children) || !avatarUrl || Boolean(error);
  return <div className="editable-avatar" ref={rootRef}>
    <input ref={inputRef} className="avatar-picker-input" type="file" accept="image/*" tabIndex={-1} onChange={upload} />
    <button className={`${className} editable-avatar-trigger${busy ? " is-busy" : ""}`} type="button" aria-haspopup="menu" aria-expanded={menuOpen} aria-busy={busy} aria-label={`${name} photo`} disabled={!profileId} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel} onPointerLeave={onPointerCancel} onClick={onClick} onDoubleClick={onDoubleClick} onContextMenu={(event) => { if (lastPointerType.current === "touch") event.preventDefault(); }}>
      {avatarUrl ? <img src={avatarUrl} alt="" draggable={false} /> : fallback ?? name.slice(0, 2).toUpperCase()}
    </button>
    {menuOpen && <div className="editable-avatar-menu" role="menu"><button type="button" role="menuitem" onClick={choosePhoto}>{avatarUrl ? "Change photo" : "Add photo"}</button></div>}
    {showSide && <div className="editable-avatar-side">
      {children}
      {!avatarUrl && <button className="button-secondary" type="button" disabled={busy || !profileId} onClick={choosePhoto}>{busy ? "Uploading…" : "Add photo"}</button>}
      {error && <span className="form-error" role="alert">{error}</span>}
    </div>}
    {zoomed && avatarUrl && <div className="avatar-lightbox" role="dialog" aria-modal="true" aria-label={`${name} photo`} onClick={() => setZoomed(false)}>
      <img src={avatarUrl} alt={`${name} photo`} />
      <button className="avatar-lightbox-close" type="button" aria-label="Close photo" autoFocus onClick={() => setZoomed(false)}>×</button>
    </div>}
  </div>;
}
