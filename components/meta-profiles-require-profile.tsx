"use client";

import Link from "next/link";
import { useRef } from "react";

export function MetaProfilesRequireProfile() {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return <>
    <button className="account-choice account-choice-button" type="button" aria-haspopup="dialog" onClick={() => dialogRef.current?.showModal()}>
      <span className="account-choice-icon" aria-hidden="true">🧩</span>
      <span><strong>Meta-Profiles</strong><small>Family, couple, group profiles</small></span>
      <span className="account-choice-arrow" aria-hidden="true">→</span>
    </button>
    <dialog ref={dialogRef} className="account-help-dialog account-require-profile-dialog" aria-labelledby="require-profile-title" onKeyDown={(event) => { if (event.key === "Escape") dialogRef.current?.close(); }}>
      <h2 id="require-profile-title">Please create an individual profile first.</h2>
      <div className="account-require-profile-actions">
        <button className="button-secondary" type="button" onClick={() => dialogRef.current?.close()}>Close</button>
        <Link className="button-primary" href="/circle/profiles/new">Create profile</Link>
      </div>
    </dialog>
  </>;
}