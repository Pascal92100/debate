"use client";

import Link from "next/link";
import { FormEvent, useRef, useState } from "react";

type Profile = { id: string; name: string };
type Circle = { id: string; name: string; ownerProfileId: string };

export function FollowProfileButton({ targetId, targetName, profiles, circles, initialProfileId }: { targetId: string; targetName: string; profiles: Profile[]; circles: Circle[]; initialProfileId?: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [profileId, setProfileId] = useState(profiles.some((profile) => profile.id === initialProfileId) ? initialProfileId! : profiles[0]?.id ?? "");
  const [circleId, setCircleId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const availableCircles = circles.filter((circle) => circle.ownerProfileId === profileId);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const response = await fetch(`/api/social/profiles/${encodeURIComponent(targetId)}/follow`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ profileId, circleId }) }).catch(() => null);
    const result = await response?.json().catch(() => null);
    setBusy(false);
    if (!response?.ok) {
      setError(result?.error || "The profile could not be followed.");
      return;
    }
    dialogRef.current?.close();
    setNotice(`${targetName} was added to your Circle.`);
  }

  return <div className="follow-profile-control">
    <button className="button-primary" type="button" onClick={() => { setError(""); setNotice(""); dialogRef.current?.showModal(); }}>Follow</button>
    {notice && <span className="save-notice" role="status">{notice}</span>}
    <dialog ref={dialogRef} className="follow-profile-dialog" aria-labelledby="follow-profile-title">
      <form onSubmit={submit}>
        <h2 id="follow-profile-title">Follow {targetName}</h2>
        {profiles.length ? <>
          <label>Follow as<select value={profileId} onChange={(event) => { setProfileId(event.target.value); setCircleId(""); setError(""); }}>{profiles.map((profile) => <option value={profile.id} key={profile.id}>{profile.name}</option>)}</select></label>
          {availableCircles.length ? <label>Circle<select value={circleId} required onChange={(event) => setCircleId(event.target.value)}><option value="" disabled>Choose a Circle</option>{availableCircles.map((circle) => <option value={circle.id} key={circle.id}>{circle.name}</option>)}</select></label> : <p>No Circles for this profile yet. Create a Circle first. <Link href={`/circle/profiles/${encodeURIComponent(profileId)}/circles`}>Create a Circle</Link></p>}
        </> : <p>Create an individual profile first. <Link href="/circle/profiles/new">Create profile</Link></p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="follow-profile-actions"><button className="button-secondary" type="button" disabled={busy} onClick={() => dialogRef.current?.close()}>Cancel</button><button className="button-primary" type="submit" disabled={busy || !circleId || !availableCircles.length}>{busy ? "Saving…" : "Follow"}</button></div>
      </form>
    </dialog>
  </div>;
}