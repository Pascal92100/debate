import Link from "next/link";
import { EntityAvatar } from "@/components/avatar-picker";
import { ProfileAvatarEditor } from "@/components/profile-avatar-editor";
import type { SocialProfile } from "@/lib/social";

export function ProfileContextBar({ profile, profiles, allowAvatarEdit = false }: { profile: SocialProfile; profiles: SocialProfile[]; allowAvatarEdit?: boolean }) {
  const own = profile.kind === "meta"
    ? (profile.ownMembers ?? []).map((id) => profiles.find((item) => item.id === id)).filter((item): item is SocialProfile => Boolean(item))
    : [];
  return <div className="profile-context-bar" aria-label="Current profile">
    {allowAvatarEdit
      ? <ProfileAvatarEditor profileId={profile.id} profileName={profile.name} initialAvatarUrl={profile.avatarUrl}><div className="profile-context-copy"><span>{profile.kind === "meta" ? "Meta-profile" : "Profile"}:</span><strong>{profile.name}</strong></div></ProfileAvatarEditor>
      : <><EntityAvatar className="social-avatar profile-context-avatar" name={profile.name} avatarUrl={profile.avatarUrl} fallback={profile.avatar} /><div className="profile-context-copy"><span>{profile.kind === "meta" ? "Meta-profile" : "Profile"}:</span><strong>{profile.name}</strong></div></>}
    {own.length > 0 && <span className="profile-context-active">· Active profile: {own.map((member, index) => <Link href={`/circle/profiles/${encodeURIComponent(member.id)}`} key={member.id}>{index > 0 && ", "}<EntityAvatar className="social-avatar profile-context-avatar" name={member.name} avatarUrl={member.avatarUrl} fallback={member.avatar} /><strong>{member.name}</strong></Link>)}</span>}
  </div>;
}
