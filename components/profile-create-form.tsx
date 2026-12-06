"use client";

import Link from "next/link";
import { FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { EditableAvatar } from "@/components/avatar-picker";
import type { SocialCircle, SocialProfile } from "@/lib/social";

const individualContexts = ["Professional", "Personal", "Political", "Dating"];
const metaContexts = ["Family", "Couple", "Group"];
function SettingInfo({ label, text }: { label: string; text: string }) {
  const [visible, setVisible] = useState(false);
  return <span className="profile-setting-info">
    <button className="content-filter-help" type="button" title={text} aria-label={`Information: ${label}`} aria-expanded={visible} onClick={() => setVisible((current) => !current)}>i</button>
    {visible && <span className="profile-setting-info-text" role="status">{text}</span>}
  </span>;
}

export const contentFilters = [
  ["forbidden", "🚫", "Forbidden: troll, insult, toxic, hate, racism, discrimination"],
  ["commercial", "🤑", "Commercial, advertising or clickbait content"],
  ["sexual", "🔞", "Sexual content: enables Kinky filtering"],
  ["shocking", "⚠️", "Shocking: violent, anxiety-inducing, disturbing, or blasphemous"],
  ["aggressive", "❌", "Aggressive tone or behavior"]
] as const;

export function ContentFilterOption({ id, emoji, text, selected, onToggle }: { id: string; emoji: string; text: string; selected: boolean; onToggle: (checked: boolean) => void }) {
  const [visible, setVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTriggered = useRef(false);
  function startPress() {
    longPressTriggered.current = false;
    timer.current = setTimeout(() => {
      longPressTriggered.current = true;
      setVisible(true);
    }, 550);
  }
  function endPress() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }
  return <div className={`content-filter-option${selected ? " selected" : ""}${visible ? " help-visible" : ""}`} onPointerDown={startPress} onPointerUp={endPress} onPointerCancel={endPress} onPointerLeave={endPress} onContextMenu={(event) => { event.preventDefault(); longPressTriggered.current = true; setVisible(true); }} onClick={(event) => {
    if (longPressTriggered.current) {
      event.preventDefault();
      event.stopPropagation();
      longPressTriggered.current = false;
    }
  }}>
    <label htmlFor={`content-filter-${id}`} title={text}><input id={`content-filter-${id}`} type="checkbox" checked={selected} onChange={(event) => onToggle(event.target.checked)} /><span aria-hidden="true">{emoji}</span></label>
    <button className="content-filter-help" type="button" aria-label={`Information: ${text}`} aria-expanded={visible} onClick={() => {
      if (longPressTriggered.current) {
        longPressTriggered.current = false;
        return;
      }
      setVisible((current) => !current);
    }}>i</button>
    {visible && <span className="content-filter-tooltip" role="tooltip">{text}</span>}
  </div>;
}

export function ProfileCreateForm({ profiles, circles, kind }: { profiles: SocialProfile[]; circles: SocialCircle[]; kind: "individual" | "meta" }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [selectedFilters, setSelectedFilters] = useState<string[]>([]);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>(() => { const own = profiles.filter((profile) => profile.kind === "individual"); return kind === "meta" && own.length === 1 ? [own[0].id] : []; });
  const [dynamicLocationEnabled, setDynamicLocationEnabled] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploadProfileId, setUploadProfileId] = useState(profiles[0]?.id ?? "");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setError("");
    const response = await fetch("/api/social/profiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind,
        category: form.get("category"),
        name: form.get("name"),
        avatarUrl,
        bio: form.get("bio"),
        visibility: form.get("visibility"),
        socialDistance: form.get("socialDistance"),
        anonymous: form.get("anonymous") === "on",
        contentFilters: selectedFilters,
        locationLabel: form.get("locationLabel"),
        dynamicLocationEnabled: form.get("dynamicLocationEnabled") === "yes",
        dynamicLocationCircleId: form.get("dynamicLocationCircleId"),
        members: selectedMemberIds
      })
    }).catch(() => null);
    const result = await response?.json().catch(() => null);
    if (!response?.ok) {
      setError(result?.error || "The profile could not be created.");
      setSaving(false);
      return;
    }
    router.push(`/circle/profiles/${encodeURIComponent(result.profile.id)}`);
    router.refresh();
  }

  const contexts = kind === "individual" ? individualContexts : metaContexts;
  const availableMembers = profiles.filter((profile) => profile.kind === "individual");

  return <form className="form-panel profile-create-page-form" onSubmit={submit}>
    <div className="field"><label htmlFor="category">{kind === "individual" ? "Profile context" : "Meta-profile type"}</label><select id="category" name="category" required defaultValue=""><option value="" disabled>Select a context</option>{contexts.map((context) => <option value={context} key={context}>{context}</option>)}</select></div>
    <div className="field"><span className="field-label">Profile photo</span>{kind === "individual" && profiles.length > 1 && <label>Upload as<select value={uploadProfileId} onChange={(event) => setUploadProfileId(event.target.value)}>{profiles.map((profile) => <option value={profile.id} key={profile.id}>{profile.name}</option>)}</select></label>}<EditableAvatar profileId={kind === "meta" ? selectedMemberIds[0] ?? availableMembers[0]?.id ?? "" : uploadProfileId} name={kind === "meta" ? "Meta-profile" : "Profile"} avatarUrl={avatarUrl} className="avatar-picker-preview" fallback="＋" onChange={setAvatarUrl} /></div>
    <div className="field"><label htmlFor="name">Unique Circles pseudonym</label><input id="name" name="name" required minLength={2} maxLength={70} placeholder={kind === "meta" ? "e.g. Doe Family" : "Choose a pseudonym"} /><span className="field-hint">Every individual and meta-profile must have a unique pseudonym across Circles.</span></div>
    {kind === "meta" && <div className="field"><label htmlFor="members">Your profile in this meta-profile</label>{availableMembers.length ? <select id="members" name="members" required value={selectedMemberIds[0] ?? ""} onChange={(event) => setSelectedMemberIds(event.target.value ? [event.target.value] : [])}><option value="" disabled>Choose one of your profiles</option>{availableMembers.map((profile) => <option value={profile.id} key={profile.id}>{profile.name} · {profile.category}</option>)}</select> : <p className="form-error" role="alert">Create an individual profile first: a meta-profile must include one of your profiles.</p>}<span className="field-hint">Your account stays private. This profile represents you in the meta-profile; other members join by invitation.</span></div>}
    <div className="field"><label htmlFor="bio">Introduction</label><textarea id="bio" name="bio" maxLength={500} placeholder="How should this profile be presented?" /></div>
    <fieldset className="profile-research-settings"><legend>For other&apos;s research</legend>
      <div className="profile-setting-block"><div className="profile-setting-title">Visibility{kind === "meta" && <SettingInfo label="Visibility" text="Choose who can discover this meta-profile." />}</div><div className="profile-choice-row">
        <label title="Ghost: for no one. This profile is hidden from other users."><input type="radio" name="visibility" value="ghost" defaultChecked /><span>Ghost</span></label>
        <label title="Connections only: exact pseudonym or link match for relatives."><input type="radio" name="visibility" value="relatives" /><span>Connections only</span></label>
        <label title="For all: default visibility; social distance still applies."><input type="radio" name="visibility" value="all" /><span>For all</span></label>
      </div></div>
      <div className="profile-setting-block"><div className="profile-setting-title">Social distance visibility{kind === "meta" && <SettingInfo label="Social distance visibility" text="Limit visibility to people outside your selected social distance." />}</div><div className="profile-choice-row distance-choice-row">
        <label title="0: everyone can see your profile."><input type="radio" name="socialDistance" value="0" defaultChecked /><span>0</span></label>
        <label title="1: your direct contacts will never see this profile."><input type="radio" name="socialDistance" value="1" /><span>1</span></label>
        <label title="2+: contacts of your contacts will not see this profile either."><input type="radio" name="socialDistance" value="2" /><span>2+</span></label>
      </div></div>
      <div className="profile-setting-block"><div className="profile-setting-title">Content filtering{kind === "meta" && <SettingInfo label="Content filtering" text="Choose the categories of content to filter for this meta-profile." />}</div><div className="content-filter-options">{contentFilters.map(([id, emoji, help]) => <ContentFilterOption key={id} id={id} emoji={emoji} text={help} selected={selectedFilters.includes(id)} onToggle={(checked) => setSelectedFilters((current) => checked ? [...current, id] : current.filter((value) => value !== id))} />)}</div></div>
      <label className="social-check-field" title="Browse without revealing which profile is currently active."><input name="anonymous" type="checkbox" /> Anonymous navigation</label>
      <div className="profile-location-fields"><div className="field"><label htmlFor="locationLabel">Location</label><input id="locationLabel" name="locationLabel" placeholder="Your location" /></div><div className="field"><span className="field-label">Dynamic location</span><div className="dynamic-location-choice"><label><input type="radio" name="dynamicLocationEnabled" value="no" checked={!dynamicLocationEnabled} onChange={() => setDynamicLocationEnabled(false)} /> No</label><label><input type="radio" name="dynamicLocationEnabled" value="yes" checked={dynamicLocationEnabled} onChange={() => setDynamicLocationEnabled(true)} /> Yes</label></div>{dynamicLocationEnabled && <><label className="dynamic-location-circle-label" htmlFor="dynamicLocationCircleId">Share location with Circle</label><select id="dynamicLocationCircleId" name="dynamicLocationCircleId" required defaultValue=""><option value="">Select a Circle</option>{circles.map((circle) => <option value={circle.id} key={circle.id}>{circle.name}</option>)}</select></>}</div></div>
    </fieldset>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="form-actions"><Link href={kind === "meta" ? "/circle/meta-profiles" : "/circle/profiles"} className="button-secondary">Cancel</Link><button className="button-primary" type="submit" disabled={saving || (kind === "meta" && selectedMemberIds.length !== 1)}>{saving ? "Creating…" : `Create ${kind === "meta" ? "meta-profile" : "profile"}`}</button></div>
  </form>;
}
