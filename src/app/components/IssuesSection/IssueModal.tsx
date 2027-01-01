import { useEffect, useState, useRef, type Dispatch, type SetStateAction } from "react";
import { X, Bell, BellRing, ThumbsUp, ImageOff, Share2 } from "lucide-react";
import { CATEGORY_CONFIG, STATUS_CONFIG } from "../../../data/constants";
import { requestText } from "../../../lib/reportDiscovery";
import { shareReport } from "../../../lib/share";

import type { Issue } from "../../../types/issue";
import CivicNextSteps from "./CivicNextSteps";
import ReportTimeline from "./ReportTimeline";
import * as Dialog from "@radix-ui/react-dialog";

type IssueModalProps = {
  onLearn: () => void;
  onTimelineRead: (id: string, revision: string) => void;
  modalIssue: Issue | null;
  setSelectedIssue: Dispatch<SetStateAction<Issue | null>>;
  savedIssueIds: string[];
  toggleSavedIssue: (id: string) => void;
  votes: Record<string, boolean>;
  handleVote: (issue: Issue) => void;
  isAdmin?: boolean;
  handleDelete?: (issueId: string) => void;
  currentUserUid?: string;
  flagged: boolean;
  handleFlag?: (issue: Issue) => void | Promise<void>;
};

export default function IssueModal ({
    modalIssue,
    onTimelineRead,
    onLearn,
    setSelectedIssue,
    savedIssueIds,
    toggleSavedIssue,
    votes,
    handleVote,
    isAdmin,
    handleDelete,
    currentUserUid,
    flagged,
    handleFlag,
}: IssueModalProps) {
    const [photoFailed, setPhotoFailed] = useState(false);
    const [copyStatus, setCopyStatus] = useState<"ready" | "copied" | "manual">("ready");
    const leavingForLearn = useRef(false);


    // Reset the broken-image state whenever a different report is opened,
    // so a previous report's failed photo doesn't stick around and hide a
    // working photo on the next one.
    useEffect(() => {
      setPhotoFailed(false);
    }, [modalIssue?.id]);

    if (!modalIssue) return null;

    const isOwnReport = !!currentUserUid && modalIssue.authorUid === currentUserUid;
    const canDelete = !!handleDelete && (isAdmin || isOwnReport);

    return (
        <Dialog.Root open onOpenChange={open => { if (!open) setSelectedIssue(null); }}>
        <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[2000] bg-black/50 backdrop-blur-sm" />
        <Dialog.Content
          onCloseAutoFocus={event => {
            if (leavingForLearn.current) { event.preventDefault(); onLearn(); return; }
            const trigger = Array.from(document.querySelectorAll<HTMLElement>(`[data-report-id="${CSS.escape(modalIssue.id)}"]`))
              .find(element => element.getClientRects().length > 0);
            if (trigger) { event.preventDefault(); trigger.focus(); }
          }}
          aria-describedby="report-description" className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[2001] bg-card border border-border rounded-sm shadow-2xl w-[calc(100%-2rem)] max-w-lg max-h-[85dvh] overflow-y-auto">
            {modalIssue.photo && !photoFailed && (
            <img
                src={modalIssue.photo}
                alt={modalIssue.title}
                className="w-full h-48 object-cover"
                onError={() => setPhotoFailed(true)}
            />
            )}
            {modalIssue.photo && photoFailed && (
            <div className="w-full h-48 flex flex-col items-center justify-center gap-2 bg-secondary text-muted-foreground">
                <ImageOff size={20} />
                <span className="text-xs font-mono">Photo unavailable</span>
            </div>
            )}

            <div className="p-6">
            <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex items-center gap-2 flex-wrap">
                <span
                    className="text-[10px] font-mono px-2 py-1 rounded-sm tracking-wide"
                    style={{
                    color: (CATEGORY_CONFIG[modalIssue.category] || { color: "#555" }).color,
                    backgroundColor: (CATEGORY_CONFIG[modalIssue.category] || { bg: "#eee" }).bg,
                    }}
                >
                    {modalIssue.category}
                </span>
                {(() => {
                    const statusCfg = STATUS_CONFIG[modalIssue.status] || STATUS_CONFIG.Open;
                    const StatusIcon = statusCfg.Icon;
                    return (
                    <span
                        className="text-[10px] font-mono px-2 py-1 rounded-sm flex items-center gap-1 tracking-wide"
                        style={{ color: statusCfg.color, backgroundColor: statusCfg.bg }}
                    >
                        <StatusIcon size={9} />
                        {modalIssue.status}
                    </span>
                    );
                })()}
                </div>
                <button
                type="button"
                onClick={() => setSelectedIssue(null)}
                className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0"
                aria-label="Close"
                >
                <X size={18} />
                </button>
            </div>

            <Dialog.Title className="font-display text-2xl text-foreground tracking-tight mb-3">
                {modalIssue.title}
            </Dialog.Title>

            <Dialog.Description id="report-description" className="text-sm text-muted-foreground leading-relaxed mb-5">
                {modalIssue.description}
            </Dialog.Description>

            <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="rounded-sm border border-border bg-secondary p-3">
                <p className="font-mono text-[9px] text-muted-foreground uppercase tracking-widest mb-1">Filed</p>
                <p className="text-sm text-foreground">{modalIssue.date}</p>
                </div>
                <div className="rounded-sm border border-border bg-secondary p-3">
                <p className="font-mono text-[9px] text-muted-foreground uppercase tracking-widest mb-1">Support</p>
                <p className="text-sm text-foreground">
                    {modalIssue.votes} residents
                </p>
                </div>
                <div className="rounded-sm border border-border bg-secondary p-3 col-span-2">
                <p className="font-mono text-[9px] text-muted-foreground uppercase tracking-widest mb-1">Location</p>
                <p className="text-sm text-foreground font-mono">
                    {modalIssue.location || `${modalIssue.lat.toFixed(5)}, ${modalIssue.lng.toFixed(5)}`}
                </p>
                </div>
            </div>

            <div className="flex items-center gap-2">
                <button
                type="button"
                onClick={() => toggleSavedIssue(modalIssue.id)}
                aria-pressed={savedIssueIds.includes(modalIssue.id)}
                className={`flex-1 flex items-center justify-center gap-1.5 text-xs font-mono px-3 py-2.5 rounded-sm border transition-colors ${
                    savedIssueIds.includes(modalIssue.id)
                    ? "bg-accent/10 border-accent/30 text-accent"
                    : "border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground"
                }`}
                >
                {savedIssueIds.includes(modalIssue.id) ? <BellRing size={12} /> : <Bell size={12} />}
                {savedIssueIds.includes(modalIssue.id) ? "Following" : "Follow"}
                </button>
                <button
                type="button"
                onClick={() => handleVote(modalIssue)}
                className={`flex-1 flex items-center justify-center gap-1.5 text-xs font-mono px-3 py-2.5 rounded-sm border transition-colors ${
                    votes[modalIssue.id]
                    ? "bg-accent/10 border-accent/30 text-accent"
                    : "border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground"
                }`}
                >
                <ThumbsUp size={12} />
                {votes[modalIssue.id] ? "Supported" : "Support"}
                </button>
                <button
                type="button"
                onClick={() => shareReport(modalIssue)}
                className="flex-1 flex items-center justify-center gap-1.5 text-xs font-mono px-3 py-2.5 rounded-sm border border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground transition-colors"
                >
                <Share2 size={12} />
                Share
                </button>
            </div>

            {savedIssueIds.includes(modalIssue.id) && <p className="mt-2 text-xs text-muted-foreground">Following on this browser.</p>}
            <div className="mt-3 text-sm">
              <button type="button" className="font-semibold underline underline-offset-4"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(requestText(modalIssue));
                    setCopyStatus("copied");
                  } catch {
                    setCopyStatus("manual");
                  }
                }}>Copy details for Ottawa 311</button>
              <span role="status" className="ml-2 text-xs">{copyStatus === "copied" && "Copied"}</span>
              {copyStatus === "manual" && <textarea aria-label="Select and copy report details" readOnly
                onFocus={event => event.target.select()} rows={5} className="w-full mt-2 border border-border rounded p-2 bg-background"
                value={requestText(modalIssue)} />}
            </div>
            <CivicNextSteps category={modalIssue.category} status={modalIssue.status} onLearn={() => {
              leavingForLearn.current = true;
              setSelectedIssue(null);
            }} />
            <ReportTimeline issue={modalIssue} isAdmin={isAdmin} isFollowing={savedIssueIds.includes(modalIssue.id)} onRead={onTimelineRead} />

            <div className="mt-4 flex flex-col gap-2">
                {handleFlag && (
                    <button
                    type="button"
                    onClick={() => handleFlag(modalIssue)}
                    disabled={flagged}
                    className="text-[10px] font-mono text-muted-foreground/50 hover:text-red-500 transition-colors disabled:opacity-40"
                    >
                    {flagged ? "Reported" : "Report this post"}
                    </button>
                )}

                {canDelete && (
                    <button
                    type="button"
                    onClick={() => handleDelete!(modalIssue.id)}
                    className="w-full text-xs font-mono px-3 py-2.5 rounded-sm border border-red-300 text-red-600 hover:bg-red-50 transition-colors"
                    >
                    {isAdmin ? "Delete report (admin)" : "Delete my report"}
                    </button>
                )}
            </div>
            </div>
        </Dialog.Content>
        </Dialog.Portal>
        </Dialog.Root>
    );
}