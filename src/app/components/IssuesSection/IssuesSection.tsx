 
import { Bell, BellRing, ThumbsUp, ChevronDown } from "lucide-react";
import { CATEGORY_CONFIG, STATUS_CONFIG } from "../../../data/constants"; 
import { useEffect, useState } from "react"
 
import type { Issue } from "../../../types/issue";

type IssuesSectionProps = {
  followedReports: Issue[];
  unreadIds: string[];
  followedLoading: boolean;
  followedError: boolean;
  storageError: boolean;
  unavailableIds: string[];
  filterCategory: string;
  setFilterCategory: (category: string) => void;
  filterStatus: string;
  setFilterStatus: (status: string) => void;
  savedIssueIds: string[];
  issuesLoading: boolean;
  visibleIssues: Issue[];
  votes: Record<string, boolean>; 
  setSelectedIssue: (issue: Issue) => void;
  toggleSavedIssue: (id: string) => void;
  handleVote: (issue: Issue) => void;
  openReportsCount: number;
  communitySupportsCount: number;
  showSavedOnly: boolean;
  setShowSavedOnly: (value: boolean) => void;
};

export default function IssuesSection({filterCategory,
  setFilterCategory,
  filterStatus,
  setFilterStatus,
  savedIssueIds,
  issuesLoading,
  visibleIssues,
  votes,
  setSelectedIssue,
  toggleSavedIssue,
  handleVote,
  openReportsCount,
  communitySupportsCount,
  showSavedOnly,
  setShowSavedOnly,
  followedReports,
  unreadIds,
  followedLoading,
  followedError,
  storageError,
  unavailableIds,
}: IssuesSectionProps) {
    const sourceIssues = showSavedOnly ? followedReports : visibleIssues;
    const displayedIssues = sourceIssues.filter(issue =>
      (filterCategory === "All" || issue.category === filterCategory) &&
      (filterStatus === "All" || issue.status === filterStatus)
    );
    const [visibleStart, setVisibleStart] = useState(0);

    useEffect(() => {
      setVisibleStart(0);
    }, [filterCategory, filterStatus, showSavedOnly, visibleIssues, savedIssueIds]);

    const visibleDisplayedIssues = displayedIssues.slice(visibleStart, visibleStart + 9);
    const hasMoreIssues = visibleStart + 9 < displayedIssues.length;

    return (
        <section id="issues" className="bg-background py-20 px-4 sm:px-6">
            <div className="max-w-6xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-5">
                <div>
                <span className="font-mono text-[10px] text-accent tracking-[0.22em] uppercase">Community</span>
                <h2 className="font-display text-4xl sm:text-5xl text-foreground mt-2 tracking-tight">Community Reports</h2>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                {["All", ...Object.keys(CATEGORY_CONFIG)].map((cat) => (
                    <button
                    key={cat}
                    onClick={() => setFilterCategory(cat)}
                    className={`px-3 py-1.5 rounded-sm text-[10px] font-mono tracking-wide border transition-colors ${
                        filterCategory === cat
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-foreground border-border hover:border-foreground/20"
                    }`}
                    >
                    {cat}
                    </button>
                ))}
                <div className="relative">
                    <label className="sr-only" htmlFor="status-filter">Filter by status</label>
                    <select
                    id="status-filter"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className={`appearance-none cursor-pointer rounded-sm border pl-3 pr-7 py-1.5 text-[10px] font-mono tracking-wide transition-colors ${
                        filterStatus !== "All"
                        ? "bg-accent/10 text-accent border-accent/30"
                        : "bg-card text-foreground border-border hover:border-foreground/20"
                    }`}
                    >
                    <option value="All">All Statuses</option>
                    {Object.keys(STATUS_CONFIG).map((status) => (
                        <option key={status} value={status}>{status}</option>
                    ))}
                    </select>
                    <ChevronDown
                    size={12}
                    className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground"
                    />
                </div>
                </div>
            </div>

            <div className="mb-6 rounded-sm border border-border bg-card/80 p-4 shadow-sm">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <p className="text-sm font-semibold text-foreground">Community Activity</p>
                    <p className="text-xs text-muted-foreground">
                    Residents have submitted {visibleIssues.length} reports to help improve the community.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <div className="rounded-sm border border-border bg-background/70 px-3 py-2 text-xs font-mono uppercase tracking-[0.2em] text-muted-foreground">
                    <span className="block text-[11px] text-foreground">{openReportsCount} open reports</span>
                    <span className="block text-[10px]">{communitySupportsCount} community supports</span>
                    </div>
                    <button
                    type="button"
                    onClick={() => {
                      setShowSavedOnly(!showSavedOnly);
                      setFilterCategory("All");
                      setFilterStatus("All");
                    }}
                    aria-pressed={showSavedOnly}
                    className={`rounded-sm border px-3 py-2 text-xs font-mono uppercase tracking-[0.2em] transition-colors ${
                        showSavedOnly
                        ? "border-accent/30 bg-accent/10 text-accent"
                        : "border-border bg-background/70 text-muted-foreground hover:border-foreground/20 hover:text-foreground"
                    }`}
                    >
                    {showSavedOnly ? "Show all reports" : `Following (${savedIssueIds.length})`}
                    </button>
                </div>
                </div>
            </div>

            <div className="mb-6 flex flex-col gap-2 text-sm text-muted-foreground">
                <p><Bell size={14} className="inline mr-2" />Follow reports to see updates here when you return. Following is saved in this browser; no email or push notifications.</p>
                {unreadIds.length > 0 && <button type="button" onClick={() => { setShowSavedOnly(true); setFilterCategory("All"); setFilterStatus("All"); }} className="self-start text-accent font-semibold hover:underline">{unreadIds.length} followed {unreadIds.length === 1 ? 'report has' : 'reports have'} new updates →</button>}
                {storageError && <p role="alert">Your browser could not save your followed reports. They may be lost when you leave.</p>}
                {followedError && <p role="alert">Some followed reports could not be refreshed. Check your connection and reload to try again.</p>}
                {showSavedOnly && unavailableIds.map(id => <div key={id} className="flex items-center justify-between gap-3 border border-border p-3 rounded-sm"><span>A followed report is no longer available.</span><button type="button" className="underline" onClick={() => toggleSavedIssue(id)}>Unfollow</button></div>)}
            </div>

            {(showSavedOnly ? followedLoading : issuesLoading) ? (
                <div className="rounded-sm border border-dashed border-border bg-card/70 p-8 text-center text-sm text-muted-foreground">
                Loading community reports…
                </div>
            ) : displayedIssues.length === 0 ? (
                <div className="rounded-sm border border-dashed border-border bg-card/70 p-8 text-center text-sm text-muted-foreground">
                {showSavedOnly
                    ? (savedIssueIds.length ? "No followed reports match these filters. Try another category or status." : "Follow a report to keep up with its progress. Your existing saved reports will appear here too.")
                    : "No issues match these filters yet. Try a different category or status, or reset the view."}
                </div>
            ) : (
                <>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleDisplayedIssues.map((issue) => {
                const cfg = CATEGORY_CONFIG[issue.category] || { color: "#555", bg: "#eee" };
                const statusCfg = STATUS_CONFIG[issue.status] || STATUS_CONFIG.Open;
                const StatusIcon = statusCfg.Icon;
                const hasVoted = votes[issue.id];
                const isSaved = savedIssueIds.includes(issue.id);
                return (
                    <div
                    key={issue.id}
                    data-report-id={issue.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedIssue(issue)}
                    onKeyDown={(e) => {
                        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                          e.preventDefault();
                          setSelectedIssue(issue);
                        }
                    }}
                    className="bg-card border border-border rounded-sm p-5 hover:shadow-lg transition-all duration-200 hover:-translate-y-1 group cursor-pointer text-left"
                    >
                    <div className="flex items-start justify-between mb-3 gap-2">
                        <span
                        className="text-[10px] font-mono px-2 py-1 rounded-sm tracking-wide"
                        style={{ color: cfg.color, backgroundColor: cfg.bg }}
                        >
                        {issue.category}
                        </span>
                        <span
                        className="text-[10px] font-mono px-2 py-1 rounded-sm flex items-center gap-1 tracking-wide flex-shrink-0"
                        style={{ color: statusCfg.color, backgroundColor: statusCfg.bg }}
                        >
                        <StatusIcon size={9} />
                        {issue.status}
                        </span>
                    </div>

                    {unreadIds.includes(issue.id) && <span className="inline-flex items-center gap-1.5 mb-3 rounded-full bg-accent/10 text-accent px-2.5 py-1 text-xs font-semibold"><span className="h-1.5 w-1.5 rounded-full bg-accent" />New update</span>}
                    <h3 className="font-semibold text-card-foreground text-sm leading-snug mb-2 group-hover:text-accent transition-colors">
                        {issue.title}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed mb-4 line-clamp-2">{issue.description}</p>

                    <div className="flex items-center justify-between pt-3 border-t border-border gap-2">
                        <span className="font-mono text-[10px] text-muted-foreground">{issue.date}</span>
                        <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={(e) => {
                            e.stopPropagation();
                            toggleSavedIssue(issue.id);
                            }}
                            aria-pressed={isSaved}
                            className={`flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-1.5 rounded-sm border transition-colors ${
                            isSaved
                                ? "bg-accent/10 border-accent/30 text-accent"
                                : "border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground"
                            }`}
                        >
                            {isSaved ? <BellRing size={12} /> : <Bell size={12} />}
                            {isSaved ? "Following" : "Follow"}
                        </button>
                        <button
                            type="button"
                            onClick={(e) => {
                            e.stopPropagation();
                            handleVote(issue);
                            }}
                            className={`flex items-center gap-1.5 text-[10px] font-mono px-2.5 py-1.5 rounded-sm border transition-colors ${
                            hasVoted
                                ? "bg-accent/10 border-accent/30 text-accent"
                                : "border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground"
                            }`}
                        >
                            <ThumbsUp size={9} />
                            {issue.votes} {hasVoted ? "supported" : "support"}
                        </button>
                        </div>
                    </div>
                    </div>
                );
                })}
                </div>

                {hasMoreIssues && (
                    <div className="mt-6 flex justify-center">
                        <button
                            type="button"
                            onClick={() => setVisibleStart((start) => start + 9)}
                            className="rounded-sm border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-foreground/20 hover:bg-background"
                        >
                            Show more
                        </button>
                    </div>
                )}
                </>
            )}
            </div>
        </section>
    )
}