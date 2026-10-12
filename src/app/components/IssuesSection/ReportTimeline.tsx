import { useEffect, useState, type FormEvent } from 'react';
import { collection, doc, onSnapshot, orderBy, query, runTransaction, serverTimestamp, type Timestamp } from 'firebase/firestore';
import { CheckCircle2, CircleDot, Clock3, Send } from 'lucide-react';
import { db, auth } from '../../../lib/firebase';
import { reportRevision } from '../../../lib/reportActivity';
import type { Issue } from '../../../types/issue';
import { STATUS_CONFIG } from '../../../data/constants';

type ReportUpdate = { id: string; message: string; status: string; createdAt: Timestamp | null };
type Props = { issue: Issue; isAdmin?: boolean; isFollowing: boolean; onRead: (id: string, revision: string) => void };

export default function ReportTimeline({ issue, isAdmin, isFollowing, onRead }: Props) {
  const [updates, setUpdates] = useState<ReportUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState(issue.status);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => { setStatus(issue.status); }, [issue.status]);
  useEffect(() => {
    setLoading(true);
    setLoadError(false);
    return onSnapshot(query(collection(db, 'reports', issue.id, 'updates'), orderBy('createdAt', 'asc')), snapshot => {
      setUpdates(snapshot.docs.map(item => ({ ...item.data(), id: item.id }) as ReportUpdate));
      setLoading(false);
    }, () => { setLoadError(true); setLoading(false); });
  }, [issue.id, attempt]);

  useEffect(() => {
    // Do not clear a badge until its actual timeline entry has loaded.
    if (isFollowing && !loading && !loadError && (!issue.lastUpdateId || updates.some(update => update.id === issue.lastUpdateId))) {
      onRead(issue.id, reportRevision(issue));
    }
  }, [issue, updates, isFollowing, loading, loadError, onRead]);

  async function publish(event: FormEvent) {
    event.preventDefault();
    const uid = auth.currentUser?.uid;
    if (!uid || !message.trim() || saving) return;
    setSaving(true);
    setSaveError('');
    setSuccess('');
    const reportRef = doc(db, 'reports', issue.id);
    const updateRef = doc(collection(reportRef, 'updates'));
    try {
      await runTransaction(db, async transaction => {
        const current = await transaction.get(reportRef);
        if (!current.exists()) throw new Error('missing-report');
        if (reportRevision({ ...current.data(), id: issue.id } as Issue) !== reportRevision(issue)) throw new Error('stale-report');
        transaction.set(updateRef, { message: message.trim(), status, authorUid: uid, source: 'localvoice_admin', createdAt: serverTimestamp() });
        transaction.update(reportRef, { status, lastUpdateId: updateRef.id, updatedAt: serverTimestamp() });
      });
      setMessage('');
      setSuccess('Update published to the community timeline.');
    } catch (error) {
      setSaveError(error instanceof Error && error.message === 'stale-report'
        ? 'This report changed while you were writing. Review its latest status and try again.'
        : 'Could not publish this update. Check your connection and admin access, then try again.');
    } finally { setSaving(false); }
  }

  return <section className="mt-7 border-t border-border pt-6" aria-labelledby="timeline-heading">
    <div className="flex items-center gap-2 mb-2">
      <Clock3 size={17} className="text-accent" />
      <h4 id="timeline-heading" className="font-display text-xl">Report timeline</h4>
    </div>
    <p className="text-xs text-muted-foreground leading-relaxed mb-5">Community tracking by LocalVoice. Posting here does not submit a 311 request. Updates are not official City of Ottawa responses.</p>
    <ol className="ml-2 border-l border-border space-y-6">
      <li className="relative pl-6">
        <CircleDot size={16} className="absolute -left-2 top-0.5 bg-card text-accent" />
        <p className="text-sm font-semibold">Report shared</p>
        <p className="text-xs text-muted-foreground mt-1">{issue.createdAt?.toDate?.().toLocaleString() || issue.date} · Resident report</p>
        <p className="text-sm text-muted-foreground mt-2">Added to LocalVoice for neighbours to see and support.</p>
      </li>
      {updates.map(update => <li key={update.id} className="relative pl-6">
        {update.status === 'Resolved' ? <CheckCircle2 size={16} className="absolute -left-2 top-0.5 bg-card text-accent" /> : <CircleDot size={16} className="absolute -left-2 top-0.5 bg-card text-accent" />}
        <p className="text-sm font-semibold">{update.status === 'Resolved' ? 'Marked resolved by LocalVoice' : `Community update · ${update.status}`}</p>
        <p className="text-xs text-muted-foreground mt-1">{update.createdAt?.toDate().toLocaleString() || 'Publishing…'} · LocalVoice admin</p>
        <p className="text-sm text-foreground mt-2 whitespace-pre-wrap break-words">{update.message}</p>
      </li>)}
    </ol>
    {loading && <p role="status" className="mt-4 text-sm text-muted-foreground">Loading updates…</p>}
    {loadError && <div role="alert" className="mt-4 text-sm text-destructive">Could not load the timeline. <button type="button" className="underline" onClick={() => setAttempt(value => value + 1)}>Try again</button></div>}
    {!loading && !loadError && updates.length === 0 && <div className="mt-5 rounded-sm bg-secondary border border-border p-4 text-sm text-muted-foreground">
      No updates have been recorded yet.{issue.status !== 'Open' && ` The current status is ${issue.status}; earlier status changes were not recorded.`} Follow this report to spot new updates when you return.
    </div>}
    {isAdmin && <form onSubmit={publish} className="mt-6 p-4 rounded-sm border border-border bg-secondary space-y-3">
      <p className="text-sm font-semibold">Publish a community update</p>
      <p className="text-xs text-muted-foreground">Posted publicly as LocalVoice admin. Explain what changed and how you know.</p>
      <label className="block text-xs" htmlFor="update-status">Report status</label>
      <select id="update-status" value={status} onChange={event => setStatus(event.target.value)} disabled={saving} className="w-full border border-border rounded-sm bg-card p-2 text-sm">
        {Object.keys(STATUS_CONFIG).map(value => <option key={value}>{value}</option>)}
      </select>
      <label className="block text-xs" htmlFor="update-message">Update</label>
      <textarea id="update-message" value={message} onChange={event => setMessage(event.target.value)} required maxLength={1000} rows={3} disabled={saving} placeholder="What has changed since the last update?" className="w-full border border-border rounded-sm bg-card p-3 text-sm" />
      <p className="text-xs text-muted-foreground text-right">{message.length}/1000</p>
      {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
      {success && <p role="status" className="text-sm text-accent">{success}</p>}
      <button type="submit" disabled={saving || !message.trim() || loading || loadError} className="flex items-center justify-center gap-2 w-full rounded-sm bg-accent text-accent-foreground p-3 text-sm font-semibold disabled:opacity-50"><Send size={14} />{saving ? 'Publishing…' : 'Publish update'}</button>
    </form>}
  </section>;
}
