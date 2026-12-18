import type { Comment, Debate } from "./debates";

export function debateReplyRecipient(debate: Debate, replyTo: string): { found: boolean; profileId?: string } {
  if (replyTo === debate.id || replyTo === "p1") return { found: true, profileId: debate.authorProfileId };
  const paragraphs = debate.content.flatMap((text) => text.replace(/\r\n?/g, "\n").split("\n").map((paragraph) => paragraph.trim()).filter(Boolean));
  const rootId = (debate.children ?? []).some((child) => child.replyTo === "p1" || child.replyTo?.startsWith("p1-")) ? "p1" : debate.id;
  if (paragraphs.some((_, index) => replyTo === (rootId === "p1" ? `p1-${index + 1}` : `${rootId}-p-${index + 1}`))) return { found: true, profileId: debate.authorProfileId };
  function find(comments: Comment[]): Comment | undefined {
    for (const comment of comments) {
      if (comment.id === replyTo || comment.paragraphs?.some((paragraph) => paragraph.id === replyTo)) return comment;
      const nested = find(comment.children ?? []);
      if (nested) return nested;
    }
    return undefined;
  }
  const target = find(debate.children ?? []);
  return target ? { found: true, profileId: target.authorProfileId } : { found: false };
}