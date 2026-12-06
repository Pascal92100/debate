import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteEntityButton } from "@/components/delete-entity-button";
import { EntityAvatar } from "@/components/avatar-picker";
import { MetaProfileMembers } from "@/components/meta-profile-members";
import { ProfileContextBar } from "@/components/profile-context-bar";
import { PublicProfileView } from "@/components/public-profile-view";
import { isPersistentStore } from "@/lib/debates";
import { getSessionAccountId } from "@/lib/auth";
import { listMetaProfileMembers, listMetaProfilesForMember } from "@/lib/meta-profile-invitations";
import { getUnreadProfileAlertCount } from "@/lib/profile-modules";
import { getPublicProfileView } from "@/lib/public-profile";
import { listCircles, listProfilesCached, markProfileActive } from "@/lib/social";

export const dynamic = "force-dynamic";

function safeReturnTo(value?: string) {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : undefined;
}

export default async function CircleProfilePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams?: Promise<{ view?: string; from?: string; returnTo?: string }> }) {
  const [{ id }, query] = await Promise.all([params, searchParams ?? Promise.resolve<{ view?: string; from?: string; returnTo?: string }>({})]);
  const [profiles, persistent] = await Promise.all([listProfilesCached(), isPersistentStore()]);
  const profile = profiles.find((item) => item.id === id);
  const accountId = persistent ? await getSessionAccountId() : "account-demo";
  const isOwner = Boolean(profile && accountId && profile.accountId === accountId);
  const publicPreview = isOwner && query.view === "public";
  if (!isOwner || publicPreview) {
    const viewerProfiles = profiles.filter((item) => item.kind === "individual" && item.accountId === accountId).map(({ id, name, avatarUrl }) => ({ id, name, avatarUrl }));
    const explicitSourceProfile = profiles.find((item) => item.id === query.from && item.kind === "individual" && item.accountId === accountId);
    const joinedRepresentative = profile?.kind === "meta"
      ? profile.members?.map((memberId) => profiles.find((item) => item.id === memberId && item.kind === "individual" && item.accountId === accountId)).find(Boolean)
      : undefined;
    const sourceProfile = explicitSourceProfile ?? joinedRepresentative;
    const sourceMetaProfiles = sourceProfile ? await listMetaProfilesForMember(sourceProfile.id) : [];
    const joinedMetaProfile = Boolean(profile?.kind === "meta" && sourceMetaProfiles.some((meta) => meta.id === profile.id));
    const viewerProfileId = sourceProfile?.id ?? (publicPreview && profile?.kind === "individual" ? profile.id : viewerProfiles[0]?.id);
    const publicView = await getPublicProfileView(id, joinedMetaProfile, publicPreview, viewerProfileId, query.view === "public");
    if (!publicView) notFound();
    const returnTo = safeReturnTo(query.returnTo) ?? (joinedMetaProfile ? "/circle/meta-profiles" : sourceProfile ? `/circle/profiles/${encodeURIComponent(sourceProfile.id)}` : "/social");
    const currentQuery = new URLSearchParams({ view: "public" });
    if (viewerProfileId) currentQuery.set("from", viewerProfileId);
    currentQuery.set("returnTo", returnTo);
    const currentUrl = `/circle/profiles/${encodeURIComponent(id)}?${currentQuery.toString()}`;
    const canFollow = viewerProfileId !== id;
    const followCircles = canFollow ? (await listCircles()).map(({ id: circleId, name, ownerProfileId }) => ({ id: circleId, name, ownerProfileId })) : [];
    return <PublicProfileView view={publicView} returnTo={returnTo} currentUrl={currentUrl} viewerProfileId={viewerProfileId} viewerProfiles={viewerProfiles} isMemberOfMetaProfile={joinedMetaProfile} followCircles={followCircles} canFollow={canFollow} />;
  }
  if (!profile) notFound();
  if (isOwner && !publicPreview) await markProfileActive(profile.id);
  const [metaMembers, unreadAlerts] = await Promise.all([
    profile.kind !== "individual" ? listMetaProfileMembers(profile.id) : Promise.resolve([]),
    getUnreadProfileAlertCount(profile.id)
  ]);
  const canInvite = true;
  const relatedMetaProfiles = profile.kind === "individual" ? await listMetaProfilesForMember(profile.id) : [];
  const previewIdentityProfileId = profile.kind === "individual" ? profile.id : metaMembers.find((member) => member.isOwn)?.id;
  const profileLinks = [
    { icon: "📝", title: "Edit Descriptions", description: "Your self-presentation", section: "descriptions" },
    { icon: "🔍", title: "Edit Searches", description: "Your preferences", section: "searches" },
    { icon: "🏠", title: "Your main timeline", description: "Your global view", section: "timeline" },
    { icon: "⭕", title: "Your Circles", description: "Trusted spaces", section: "circles" },
    { icon: "👥", title: "Communities / Groups", description: "Shared interests", section: "communities" },
    { icon: "💬", title: "Your Forums", description: "Topics you follow or created", section: "forums" },
    { icon: "🔔", title: "Alerts", description: "Visits and replies", section: "alerts", count: unreadAlerts },
    { icon: "⚖️", title: "Your debates and discussions", description: "Debates or simple discussions", section: "discussions" },
    { icon: "📨", title: "Private Discussions", description: "1-to-1 exchanges", section: "private-discussions" },
    { icon: "📅", title: "Your Events", description: "Upcoming and past", section: "events" },
    { icon: "⭐", title: "Followed Profiles", description: "Your favorites", section: "following" },
    { icon: "🛒", title: "Shop", description: "Services and tools", section: "shop" }
  ];

  return <main className="social-shell social-directory-shell">
    <div className="social-page-heading"><div><p className="eyebrow">Circles</p><h1>{profile.kind === "individual" ? "Profile" : "Meta-profile"}</h1></div><div className="description-heading-actions">{((profile.visibility === "all" && profile.socialDistance === 0) || (profile.kind === "meta" && previewIdentityProfileId)) && <Link className="button-secondary" href={`/circle/profiles/${encodeURIComponent(profile.id)}?view=public${previewIdentityProfileId ? `&from=${encodeURIComponent(previewIdentityProfileId)}` : ""}&returnTo=${encodeURIComponent(`/circle/profiles/${profile.id}`)}`}>Preview public view</Link>}<Link className="back-link" href="/circle">← Account</Link></div></div>
    {!persistent && <p className="notice social-notice">This profile's contributions are temporary without DATABASE_URL.</p>}
    {profile.kind === "meta" && <ProfileContextBar profile={profile} profiles={profiles} />}
    <section className="profile-detail-header"><EntityAvatar className="social-avatar social-avatar-large" name={profile.name} avatarUrl={profile.avatarUrl} href={`/circle/profiles/${encodeURIComponent(profile.id)}?view=public&from=${encodeURIComponent(previewIdentityProfileId ?? profile.id)}&returnTo=${encodeURIComponent(`/circle/profiles/${profile.id}`)}`} /><div><h2>{profile.name}</h2><p>{profile.kind === "individual" ? "Individual profile" : `${profile.category} (Meta-profile)`}</p><p>{profile.bio}</p></div></section>
    {profile.kind !== "individual" && <MetaProfileMembers metaProfileId={profile.id} members={metaMembers} canInvite={canInvite} viewerProfileId={metaMembers.find((member) => member.isOwn)?.id} returnTo={`/circle/profiles/${encodeURIComponent(profile.id)}`} />}
    {relatedMetaProfiles.length > 0 && <section className="profile-members"><div className="account-section-heading"><div><p className="eyebrow">Shared identities</p><h2>Meta-profiles this profile belongs to</h2></div><span>{relatedMetaProfiles.length}</span></div><div className="account-profile-list">{relatedMetaProfiles.map((metaProfile) => <Link className="account-profile-row" href={`/circle/profiles/${encodeURIComponent(metaProfile.id)}?view=public&from=${encodeURIComponent(profile.id)}&returnTo=${encodeURIComponent(`/circle/profiles/${profile.id}`)}`} key={metaProfile.id}><EntityAvatar className="social-avatar" name={metaProfile.name} avatarUrl={metaProfile.avatarUrl} fallback={metaProfile.avatar} /><span><strong>{metaProfile.name}</strong><small>{metaProfile.category} · Meta-profile</small></span><span className="account-profile-row-arrow">→</span></Link>)}</div></section>}
    <section className="profile-links-section"><div className="account-section-heading"><div><p className="eyebrow">Profile Links</p><h2>Choose a space</h2></div></div><nav className="profile-link-grid" aria-label={`${profile.name} sections`}>{profileLinks.map((item) => <Link className="account-choice profile-link-choice" href={item.section === "descriptions" ? `/circle/profiles/${encodeURIComponent(profile.id)}/descriptions` : `/circle/profiles/${encodeURIComponent(profile.id)}/${item.section}`} key={item.section}><span className="account-choice-icon" aria-hidden="true">{item.icon}{item.section === "alerts" && item.count ? <span className="account-alert-badge" aria-label={`${item.count} unread alerts`}>{item.count}</span> : null}</span><span><strong>{item.title}</strong><small>{item.description}</small></span><span className="account-choice-arrow" aria-hidden="true">→</span></Link>)}</nav></section>
    {canInvite && <DeleteEntityButton endpoint={`/api/social/profiles/${encodeURIComponent(profile.id)}`} label={`Delete ${profile.kind === "individual" ? "profile" : "meta-profile"}`} confirmation={`Permanently delete ${profile.name} and content owned by this profile? This cannot be undone.`} redirectTo={profile.kind === "individual" ? "/circle/profiles" : "/circle/meta-profiles"} />}
  </main>;
}
