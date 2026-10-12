import type { Issue } from '../types/issue';

// Support votes are deliberately not revisions: only report updates trigger badges.
export function reportRevision(issue: Issue): string {
  return issue.lastUpdateId || `status:${issue.status}`;
}

export function parseFollowedIds(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw || '[]');
    return Array.isArray(value)
      ? [...new Set(value.filter((id): id is string => typeof id === 'string' && id.length > 0 && !id.includes('/')))]
      : [];
  } catch { return []; }
}

export function parseSeenUpdates(raw: string | null): Record<string, string> {
  try {
    const value: unknown = JSON.parse(raw || '{}');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([, revision]) => typeof revision === 'string'));
  } catch { return {}; }
}

export function hasUnreadUpdate(issue: Issue, seen: Record<string, string>): boolean {
  return Object.hasOwn(seen, issue.id) && seen[issue.id] !== reportRevision(issue);
}
