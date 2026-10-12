import { useCallback, useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { hasUnreadUpdate, parseFollowedIds, parseSeenUpdates, reportRevision } from '../lib/reportActivity';
import type { Issue } from '../types/issue';

// Keep the original storage key so existing saved reports migrate automatically.
const FOLLOWED_KEY = 'localvoice-saved-issues';
const SEEN_KEY = 'localvoice-seen-updates';
function readStorage(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function useFollowedReports() {
  const [ids, setIds] = useState(() => parseFollowedIds(readStorage(FOLLOWED_KEY)));
  const [seen, setSeen] = useState(() => parseSeenUpdates(readStorage(SEEN_KEY)));
  const [reports, setReports] = useState<Record<string, Issue>>({});
  const [pending, setPending] = useState<string[]>([]);
  const [failed, setFailed] = useState<string[]>([]);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(FOLLOWED_KEY, JSON.stringify(ids));
      localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
      setStorageError(false);
    } catch { setStorageError(true); }
  }, [ids, seen]);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === FOLLOWED_KEY || event.key === null) setIds(parseFollowedIds(readStorage(FOLLOWED_KEY)));
      if (event.key === SEEN_KEY || event.key === null) setSeen(parseSeenUpdates(readStorage(SEEN_KEY)));
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  useEffect(() => {
    setPending(ids);
    setFailed([]);
    // Individual listeners also retrieve followed reports outside the newest 200.
    const unsubscribes = ids.map(id => onSnapshot(doc(db, 'reports', id), snapshot => {
      setPending(previous => previous.filter(value => value !== id));
      setFailed(previous => previous.filter(value => value !== id));
      if (!snapshot.exists()) {
        setReports(previous => { const next = { ...previous }; delete next[id]; return next; });
        return;
      }
      const issue = { ...snapshot.data(), id } as Issue;
      setReports(previous => ({ ...previous, [id]: issue }));
      // Existing bookmarks start from the first observed revision, not invented history.
      setSeen(previous => Object.hasOwn(previous, id) ? previous : { ...previous, [id]: reportRevision(issue) });
    }, () => {
      setPending(previous => previous.filter(value => value !== id));
      setFailed(previous => [...new Set([...previous, id])]);
    }));
    return () => unsubscribes.forEach(unsubscribe => unsubscribe());
  }, [ids]);

  const toggle = (id: string, issue?: Issue) => {
    if (ids.includes(id)) {
      setIds(previous => previous.filter(value => value !== id));
      setSeen(previous => { const next = { ...previous }; delete next[id]; return next; });
    } else {
      if (issue) setSeen(previous => ({ ...previous, [id]: reportRevision(issue) }));
      setIds(previous => [...new Set([...previous, id])]);
    }
  };
  const markRead = useCallback((id: string, revision: string) => {
    setSeen(previous => previous[id] === revision ? previous : { ...previous, [id]: revision });
  }, []);
  const followedReports = ids.flatMap(id => reports[id] ? [reports[id]] : []);
  const unreadIds = followedReports.filter(issue => hasUnreadUpdate(issue, seen)).map(issue => issue.id);
  const unavailableIds = ids.filter(id => !reports[id] && !pending.includes(id) && !failed.includes(id));

  return { ids, toggle, markRead, followedReports, unreadIds, unavailableIds,
    loading: pending.length > 0, error: failed.length > 0, storageError };
}
