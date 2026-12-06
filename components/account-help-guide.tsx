"use client";

import { useEffect, useState } from "react";

export function AccountHelpGuide() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return <section className="account-intro">
    <button className="account-help-link" type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>Check out the help guide to use Circles more effectively</button>
    {open && <div className="account-help-backdrop" onClick={() => setOpen(false)}>
      <div className="account-help-dialog" role="dialog" aria-modal="true" aria-labelledby="account-help-title" onClick={(event) => event.stopPropagation()}>
        <h2 id="account-help-title">Using Circles</h2>
        <p>Your account is completely private and invisible to others.</p>
        <p>Create separate profiles for different areas of your life — friends &amp; acquaintances, professional life, dating, activism, and more.</p>
        <p>Within each profile, create separate circles for different groups of people — family, friends, sports, community groups, and more. This way, you can share each post with the people it’s intended for.</p>
        <p>Create meta-profiles for your family, company, club, or any group you belong to. Give your group its own identity so you can post, connect, and be discovered as a group.</p>
        <button className="button-primary" type="button" autoFocus onClick={() => setOpen(false)}>Close</button>
      </div>
    </div>}
  </section>;
}
