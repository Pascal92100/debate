"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { DeleteEntityButton } from "@/components/delete-entity-button";
import { EntityAvatar } from "@/components/avatar-picker";
import { MediaPicker } from "@/components/media-picker";
import { MediaGallery } from "@/components/media-gallery";
import { SocialPostDiscussion } from "@/components/social-post-discussion";
import { ContentFilterOption, contentFilters } from "@/components/profile-create-form";
import type { MediaAttachment } from "@/lib/media";
import type { SocialCircle, SocialPost, SocialProfile } from "@/lib/social";

const reactions = ["👍", "👎", "⚠️", "🔑", "💡", "🎓", "❌", "❓", "☀️"];

export function SocialFeed({ initialPosts, circles, profiles, persistent, initialCircleId = "", initialProfileId = "", profileTimeline = false }: { initialPosts: SocialPost[]; circles: SocialCircle[]; profiles: SocialProfile[]; persistent: boolean; initialCircleId?: string; initialProfileId?: string; profileTimeline?: boolean }) {
  const [posts, setPosts] = useState(initialPosts);
  const [selectedCircle, setSelectedCircle] = useState(initialCircleId);
  const [postKind, setPostKind] = useState<"publication" | "debate">("publication");
  const [formats, setFormats] = useState<string[]>(["text"]);
  const [media, setMedia] = useState<MediaAttachment[]>([]);
  const [safetyTags, setSafetyTags] = useState<string[]>([]);
  const [composerTitle, setComposerTitle] = useState("");
  const [profileId, setProfileId] = useState(initialProfileId || profiles[0]?.id || "");
  const [wall, setWall] = useState(false);
  const [composerOpen, setComposerOpen] = useState(!profileTimeline);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setBusy(true);
    setError("");
    const response = await fetch("/api/social/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: postKind === "debate" ? form.get("title") : composerTitle,
        body: form.get("body"),
        circleId: form.get("circleId") || null,
        profileId,
        theme: form.get(postKind === "debate" ? "theme" : "postTheme"),
        topicTags: form.get("topicTags"),
        languageCode: form.get("languageCode"),
        locationLabel: form.get("locationLabel"),
        startDebate: postKind === "debate",
        formats,
        media,
        safetyTags,
        target: form.get("target"),
        duration: form.get("duration"),
        event: formats.includes("event") ? { title: composerTitle, startsAt: form.get("eventStartsAt") ? new Date(String(form.get("eventStartsAt"))).toISOString() : null, location: form.get("eventLocation") } : null
      })
    }).catch(() => null);
    const result = await response?.json().catch(() => null);
    if (!response?.ok) {
      setError(result?.error || "The post could not be saved.");
      setBusy(false);
      return;
    }
    setPosts((current) => [result.post as SocialPost, ...current]);
    formElement.reset();
    setBusy(false);
    setPostKind("publication");
    setFormats(["text"]);
    setMedia([]);
    setSafetyTags([]);
    setComposerTitle("");
    setComposerOpen(false);
    if (result.debate?.id) router.push(`/debates/${encodeURIComponent(result.debate.id)}`);
  }

  async function react(postId: string, reaction: string, authorProfileId: string) {
    const response = await fetch(`/api/social/posts/${encodeURIComponent(postId)}/reactions`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reaction, profileId: authorProfileId })
    }).catch(() => null);
    const result = await response?.json().catch(() => null);
    if (response?.ok) setPosts((current) => current.map((post) => post.id === postId ? { ...post, reactions: result.reactions } : post));
  }

  async function startDebate(post: SocialPost) {
    setNotice("");
    const response = await fetch(`/api/social/posts/${encodeURIComponent(post.id)}/debate`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ theme: "lifestyle-ideas" })
    }).catch(() => null);
    const result = await response?.json().catch(() => null);
    if (!response?.ok) {
      setNotice(result?.error || "The debate could not be created.");
      return;
    }
    router.push(`/debates/${encodeURIComponent(result.debateId)}`);
  }

  function toggleFormat(format: string) {
    setFormats((current) => current.includes(format) ? current.filter((item) => item !== format) : [...current, format]);
  }

  const filteredPosts = posts.filter((post) => (!selectedCircle || post.circleId === selectedCircle) && (!initialProfileId || post.profileId === initialProfileId));
  const profileReturnTo = profileTimeline && initialProfileId ? `/circle/profiles/${encodeURIComponent(initialProfileId)}/timeline` : "/social";
  const publicProfileHref = (targetProfileId: string) => `/circle/profiles/${encodeURIComponent(targetProfileId)}?view=public&from=${encodeURIComponent(profileId)}&returnTo=${encodeURIComponent(profileReturnTo)}`;

  return <div className={`social-layout${profileTimeline ? " profile-timeline-layout" : ""}`}>
    <aside className="social-sidebar">
      <div className="social-current-profile"><EntityAvatar className="social-avatar" name={profiles.find((profile) => profile.id === profileId)?.name ?? "John Doe"} avatarUrl={profiles.find((profile) => profile.id === profileId)?.avatarUrl} href={publicProfileHref(profileId)} /><div><strong>{profiles.find((profile) => profile.id === profileId)?.name ?? "John Doe"}</strong><small>Active profile</small></div></div>
      <div className="social-side-heading">Your Circles</div>
      <button className={`social-filter${selectedCircle === "" ? " active" : ""}`} onClick={() => setSelectedCircle("")}>All Circles</button>
      {circles.map((circle) => <button key={circle.id} className={`social-filter${selectedCircle === circle.id ? " active" : ""}`} onClick={() => setSelectedCircle(circle.id)}><EntityAvatar className="circle-initial" name={circle.name} avatarUrl={circle.avatarUrl} fallback={circle.name.slice(0, 1)} />{circle.name}</button>)}
      <Link className="sidebar-link" href="/social/circles">Manage Circles →</Link>
    </aside>

    <main className="social-main">
      <section className="social-composer">
        <div className="social-composer-heading"><div><p className="eyebrow">{profileTimeline ? "Profile space" : "Your network"}</p><h1>{profileTimeline ? "Your main timeline" : "Circles feed"}</h1></div><div className="social-timeline-toolbar">{profileTimeline && <button className="button-primary social-create-post" type="button" aria-expanded={composerOpen} onClick={() => setComposerOpen((open) => !open)}>{composerOpen ? "Close" : "+ Create new post"}</button>}<div className="feed-view-switch" role="group" aria-label="Feed layout"><button type="button" className={!wall ? "active" : ""} aria-pressed={!wall} onClick={() => setWall(false)}>Feed</button><button type="button" className={wall ? "active" : ""} aria-pressed={wall} onClick={() => setWall(true)}>Wall</button></div></div></div>
        {(!profileTimeline || composerOpen) && <>
        <div className="social-post-mode" role="group" aria-label="Post type">
          <button type="button" className={postKind === "publication" ? "active" : ""} onClick={() => { setPostKind("publication"); setComposerTitle(""); }}>Post</button>
          <button type="button" className={postKind === "debate" ? "active" : ""} onClick={() => { setPostKind("debate"); setComposerTitle(""); }}>⚖️ Start a debate</button>
        </div>
        <form className="social-compose-form" onSubmit={submit}>
          {postKind === "debate" && <div className="social-form-row"><label>Debate title<input name="title" required minLength={4} maxLength={140} placeholder="The question to discuss" /></label><label>Theme<select name="theme"><option value="lifestyle-ideas">Ideas / society</option><option value="politics-society">Politics / society</option><option value="culture-entertainment">Culture</option><option value="science-health">Science / health</option><option value="economy-tech">Economy / work / tech</option><option value="sports">Sports</option></select></label></div>}
          {postKind === "publication" && <fieldset className="publication-format-picker"><legend>Format</legend>{[["text", "Text"], ["image", "Photo"], ["video", "Video"], ["reel", "Reel"], ["event", "Event"], ["alert", "Alert"]].map(([value, label]) => <label className={`goal-option${formats.includes(value) ? " selected" : ""}`} key={value}><input type="checkbox" checked={formats.includes(value)} onChange={() => toggleFormat(value)} /><span>{label}</span></label>)}</fieldset>}
          {postKind === "publication" && <div className="social-form-row"><label>Theme<select name="postTheme"><option value="">No specific theme</option><option value="politics-society">Politics / society</option><option value="culture-entertainment">Culture / entertainment</option><option value="sports">Sport</option><option value="science-health">Science / health</option><option value="economy-tech">Economy / work / tech</option><option value="lifestyle-ideas">Lifestyle / ideas</option><option value="other">Other</option></select></label><label>Language<input name="languageCode" maxLength={40} placeholder="e.g. French" /></label></div>}
          {postKind === "publication" && <div className="social-form-row"><label>Tags<input name="topicTags" maxLength={600} placeholder="Comma-separated topics" /></label><label>Location<input name="locationLabel" maxLength={120} placeholder="Optional place name" /></label></div>}
          {postKind === "publication" && formats.includes("event") && <label>Event title<input name="eventTitle" required minLength={2} placeholder="Event name" value={composerTitle} onChange={(event) => setComposerTitle(event.target.value)} /></label>}
          <label className="social-body-label" htmlFor="social-body">{postKind === "debate" ? "Opening argument" : formats.includes("alert") ? "Alert message" : formats.includes("event") ? "Event description" : "What's new?"}</label>
          <textarea id="social-body" name="body" required={!media.length && !formats.includes("event") && !formats.includes("alert")} minLength={postKind === "debate" ? 8 : 0} maxLength={5000} placeholder={postKind === "debate" ? "Set the context and make your first argument. Each line will become a separate argument." : "Share an idea, link, or update…"} />
          {postKind === "publication" && formats.includes("event") && <div className="social-form-row"><label>Event date and time<input name="eventStartsAt" type="datetime-local" required /></label><label>Event location<input name="eventLocation" placeholder="Online or a place" required /></label></div>}
          {postKind === "publication" && formats.includes("alert") && <div className="social-form-row"><label>Target<select name="target"><option value="feed">Publication feed</option><option value="story">Story</option></select></label><label>Duration<select name="duration"><option value="permanent">Permanent</option><option value="1h">1 hour</option><option value="1d">1 day</option><option value="1w">1 week</option></select></label></div>}
          {postKind === "publication" && <fieldset className="publication-format-picker"><legend>Safety tags</legend><div className="content-filter-options">{contentFilters.map(([id, emoji, description]) => <ContentFilterOption key={id} id={`post-${id}`} emoji={emoji} text={description} selected={safetyTags.includes(id)} onToggle={(checked) => setSafetyTags((current) => checked ? [...current, id] : current.filter((value) => value !== id))} />)}</div></fieldset>}
          {(postKind === "debate" || formats.some((format) => ["image", "video", "reel"].includes(format))) && <MediaPicker profileId={profileId} media={media} onChange={setMedia} compact />}
          <div className="social-compose-footer"><div className="social-compose-selects"><label>Author profile<select value={profileId} onChange={(event) => setProfileId(event.target.value)}>{profiles.map((profile) => <option value={profile.id} key={profile.id}>{profile.name} · {profile.category}</option>)}</select></label><label>Post to<select name="circleId"><option value="">Public feed</option>{circles.map((circle) => <option value={circle.id} key={circle.id}>{circle.name}</option>)}</select></label></div><button className="button-primary" type="submit" disabled={busy}>{busy ? "Posting…" : postKind === "debate" ? "Post and open debate" : "Post"}</button></div>
          {error && <p className="form-error" role="alert">{error}</p>}
        </form>
        </>}
      </section>

      {!persistent && <p className="notice social-notice">Demo mode: posts and reactions are temporary. Set DATABASE_URL to keep them.</p>}
      {notice && <p className="form-error" role="status">{notice}</p>}
      <div className={wall ? "social-post-grid" : "social-post-list"}>
        {filteredPosts.map((post) => <article className="social-post" id={post.id} key={post.id}>
          <header className="social-post-header"><EntityAvatar className="social-avatar" name={post.author} avatarUrl={profiles.find((profile) => profile.id === post.profileId)?.avatarUrl ?? post.avatarUrl} href={publicProfileHref(post.profileId)} /><div className="social-post-author"><strong>{post.author}</strong><span>{post.circleName || (post.circleId ? "Shared with this profile" : "Public feed")} · {new Date(post.createdAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</span></div><span className={`post-kind-label ${post.kind}`}>{post.kind === "debate" ? "Debate" : post.kind === "event" ? "Event" : post.kind === "alert" ? "Alert" : "Post"}</span></header>
          <div className="social-post-copy">{post.title !== "Post" && <h2>{post.title}</h2>}{post.body && <p>{post.body}</p>}</div>
          <MediaGallery media={post.media} />
          {post.kind === "event" && post.metadata?.startsAt && <p className="social-post-meta-detail">Event · {new Date(post.metadata.startsAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}{post.metadata.location && ` · ${post.metadata.location}`}</p>}
          {post.kind === "alert" && <p className="social-post-meta-detail">Alert · {post.metadata?.target === "story" ? "Story" : "Feed"} · {post.metadata?.duration === "permanent" ? "Permanent" : post.metadata?.duration === "1h" ? "1 hour" : post.metadata?.duration === "1d" ? "1 day" : "1 week"}</p>}
          <div className="social-post-subtext">{post.subtext}</div>
          <footer className="social-post-actions"><div className="social-reactions" aria-label="Reactions">{reactions.map((reaction) => <button key={reaction} title={`React ${reaction}`} onClick={() => react(post.id, reaction, profileId)}>{reaction}{post.reactions?.[reaction] ? <small>{post.reactions[reaction]}</small> : null}</button>)}</div></footer>
          {post.kind !== "debate" && <SocialPostDiscussion postId={post.id} profileId={profileId} initialCount={post.commentsCount} />}
          {post.debateId ? <Link className="linked-debate" href={`/debates/${encodeURIComponent(post.debateId)}`}>Open linked debate ↗</Link> : <button className="text-action" type="button" onClick={() => startDebate(post)}>⚖️ Turn this post into a debate</button>}
          {profiles.some((profile) => profile.id === post.profileId) && <DeleteEntityButton endpoint={`/api/social/posts/${encodeURIComponent(post.id)}`} label="Delete post" confirmation={`Delete “${post.title}” and its linked debate, if any? This cannot be undone.`} iconOnly onDeleted={() => setPosts((current) => current.filter((item) => item.id !== post.id))} />}
        </article>)}
        {filteredPosts.length === 0 && <div className="empty-state">No posts in this Circle yet.</div>}
      </div>
    </main>

    <aside className="social-right-rail"><div className="social-rail-heading">Spaces</div>{circles.map((circle) => <Link href={`/social?circle=${encodeURIComponent(circle.id)}`} className="social-circle-card" key={circle.id}><EntityAvatar className="circle-initial" name={circle.name} avatarUrl={circle.avatarUrl} fallback={circle.name.slice(0, 1)} /><span><strong>{circle.name}</strong><small>{circle.memberCount} members · {circle.locationMode}</small></span></Link>)}<Link className="sidebar-link" href="/social/profiles">Discover profiles →</Link><p className="prototype-note">The prototype also includes Wall views, themed descriptions, and search preferences.</p></aside>
  </div>;
}
