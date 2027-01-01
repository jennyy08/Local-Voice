import { nearbyReports } from "../../../lib/reportDiscovery";
import type { Issue } from "../../../types/issue";
import LocationTools from "./LocationTools";
import type { Address, Pin } from "../../../lib/ottawa";
import { type Dispatch, type SetStateAction } from "react";
import { Camera, MapPin, X, ArrowRight, ArrowLeft, Check, CircleAlert, CheckCircle2 } from "lucide-react";
import { CATEGORY_CONFIG } from "../../../data/constants"

// Define the shape of your form state
type ReportFormState = {
  title: string;
  category: string;
  location: string;
  description: string;
};

type ReportFormProps = {
  reports: Issue[];
  onOpenReport: (report: Issue) => void;
  draftPin: Pin | null;
  chooseAddress: (place: Address) => void;
  locateUser: () => void;
  locatingUser: boolean;
  confirmedPin: boolean;
  setConfirmedPin: (value: boolean) => void;
  startAnother: () => void;
  clearError: () => void;
  reportSubmitted: boolean;
  submitting: boolean;
  submitError: string | null;
  reportForm: ReportFormState;
  setReportForm: Dispatch<SetStateAction<ReportFormState>>;
  handleReport: (e: React.FormEvent) => void;
  photoDataUrl: string | null;
  setPhotoFile: Dispatch<SetStateAction<File | null>>;
  setPhotoDataUrl: Dispatch<SetStateAction<string | null>>;
  handlePhotoChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  convertingPhoto: boolean;
};

export default function ReportForm(props: ReportFormProps) {
  const {
    draftPin, chooseAddress, locateUser, locatingUser, confirmedPin, setConfirmedPin,
    reportSubmitted, submitting, submitError, reportForm, setReportForm, handleReport,
    photoDataUrl, setPhotoFile, setPhotoDataUrl, handlePhotoChange, convertingPhoto,
    startAnother, clearError,
  } = props;
  const location = reportForm.location;
  const nearby = draftPin ? nearbyReports(props.reports, draftPin) : [];
  const waiting = location === "Locating address…";
  const ready = !!draftPin && !waiting && !!location.trim();
  const busy = submitting || convertingPhoto;
  function changeStep(confirmed: boolean) {
    clearError();
    setConfirmedPin(confirmed);
    requestAnimationFrame(() => {
      const target = document.getElementById(confirmed ? "issue-title" : "address-search");
      target?.focus({ preventScroll: true });
      if (window.innerWidth < 1024) {
        document.getElementById(confirmed ? "report-progress" : "map")?.scrollIntoView({ block: "start" });
      }
    });
  }

  if (reportSubmitted) return (
    <div role="status" className="flex flex-col justify-center items-start p-6 sm:p-9 gap-4">
      <CheckCircle2 size={36} className="text-accent" />
      <h3 className="font-display text-3xl">Your report is live</h3>
      <p className="text-sm text-muted-foreground">For City service, submit a separate request to Ottawa 311.</p>
      <a href="#issues" className="lv-action px-5">View community reports <ArrowRight size={16}/></a>
      <button type="button" onClick={() => { startAnother(); changeStep(false); }} className="text-sm underline underline-offset-4">Report another issue</button>
    </div>
  );

  return (
    <div className="min-w-0 flex flex-col p-5 sm:p-7 lg:p-6">
      <ol id="report-progress" aria-label="Report progress" className="scroll-mt-20 flex items-center gap-3 text-sm font-medium mb-4">
        <li aria-current={!confirmedPin ? "step" : undefined} className="flex gap-2 items-center">
          <span className="lv-number">{confirmedPin ? <Check size={15}/> : "1"}</span>Location
        </li>
        <li className="flex-1 border-t border-border" aria-hidden />
        <li aria-current={confirmedPin ? "step" : undefined} className="flex gap-2 items-center">
          <span className={confirmedPin ? "lv-number" : "lv-number lv-next"}>2</span>Issue details
        </li>
      </ol>
      {!confirmedPin ? (
        <div className="flex flex-col gap-4 flex-1">
          <div>
            <h3 className="font-display text-[1.65rem] sm:text-3xl leading-tight">Where is the issue?</h3>
            <p className="text-sm text-muted-foreground mt-1">Tap the map or search by address.</p>
          </div>
          {nearby.length > 0 && (
            <details className="rounded-lg border border-border bg-secondary px-3 py-2 text-sm">
              <summary className="cursor-pointer font-semibold">{nearby.length} nearby {nearby.length === 1 ? "report" : "reports"} within 150 m</summary>
              {nearby.map(({ report, metres }) => (
                <button type="button" key={report.id} data-report-id={report.id} onClick={() => props.onOpenReport(report)}
                  className="flex w-full items-center gap-2 border-t border-border mt-2 pt-2 text-left hover:underline">
                  <span className="truncate">{report.title}</span>
                  <span className="ml-auto shrink-0 text-xs text-muted-foreground">{Math.round(metres)} m</span>
                </button>
              ))}
            </details>
          )}
          <LocationTools pin={draftPin} onChoose={chooseAddress}
            onLocate={locateUser} locating={locatingUser} />
          <div className="mt-auto">
            {draftPin && (
              <div>
                <label htmlFor="public-location" className="text-sm font-semibold block mb-1.5">Public address or landmark</label>
                <input id="public-location" value={location} maxLength={300} readOnly={waiting}
                  className="lv-field w-full" placeholder="Street or intersection"
                  onChange={e => setReportForm(p => ({ ...p, location: e.target.value }))}/>
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-2 mb-3">
              {draftPin ? "Editing the address won’t move the pin." : "The pin and address will be visible to everyone."}
            </p>
            <button type="button" className="lv-action w-full" disabled={!ready || locatingUser}
              onClick={() => changeStep(true)}>Confirm public location <ArrowRight size={17}/></button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleReport} className="flex-1 flex flex-col gap-3" aria-busy={submitting}>
          <div className="flex gap-2 items-center text-sm border-b border-border pb-3">
            <MapPin size={16} className="shrink-0 text-accent"/>
            <span className="min-w-0 break-words" title={location}>{location || "Edit the pin to restore its public address."}</span>
            <button type="button" disabled={busy} onClick={() => changeStep(false)}
              className="ml-auto shrink-0 inline-flex gap-1 items-center underline underline-offset-4"><ArrowLeft size={14}/>Edit pin</button>
          </div>
          <fieldset disabled={busy} className="min-w-0 space-y-3">
            <legend className="sr-only">Issue details</legend>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8.5rem]">
              <label className="block min-w-0 text-sm font-semibold">Issue title
                <input id="issue-title" className="lv-field block w-full mt-1.5" value={reportForm.title}
                  onChange={e => setReportForm(p => ({ ...p, title: e.target.value }))}
                  placeholder="Pothole near the bus stop" required maxLength={199} pattern={String.raw`.*\S.*`} />
              </label>
              <label className="block text-sm font-semibold">Category
                <select className="lv-field block w-full mt-1.5" value={reportForm.category}
                  onChange={e => setReportForm(p => ({ ...p, category: e.target.value }))}>
                  {Object.keys(CATEGORY_CONFIG).map(key => <option key={key}>{key}</option>)}
                </select>
              </label>
            </div>
            <label className="block text-sm font-semibold">Description
              <textarea className="lv-field block w-full mt-1.5 resize-y" rows={3} required maxLength={1999}
                value={reportForm.description} onChange={e => setReportForm(p => ({ ...p, description: e.target.value }))}
                placeholder="What did you notice? Include a landmark or the side of the street." />
            </label>
            {photoDataUrl ? (
              <div className="flex items-center gap-3 text-sm">
                <img src={photoDataUrl} alt="Photo preview" className="size-14 object-cover rounded-lg"/>
                <button type="button" onClick={() => { clearError(); setPhotoFile(null); setPhotoDataUrl(null); }}
                  className="flex items-center gap-1 underline"><X size={15}/> Remove photo</button>
              </div>
            ) : <label className="flex gap-2 items-center relative cursor-pointer rounded-lg border border-dashed border-muted-foreground/50 px-3 py-2 text-sm focus-within:ring-2 focus-within:ring-accent">
              <Camera size={18}/>{convertingPhoto ? "Converting photo…" : "Add a photo"}
              <span className="text-xs text-muted-foreground ml-auto">Optional · 5 MB max</span>
              <input type="file" aria-label="Add a photo" accept="image/jpeg,image/png,image/webp,image/heic,.heic"
                className="absolute inset-0 opacity-0 cursor-pointer w-full" onChange={handlePhotoChange}/>
            </label>}
          </fieldset>
          <details className="text-xs text-muted-foreground">
            <summary className="cursor-pointer w-fit underline underline-offset-4">Privacy &amp; review</summary>
            <p className="mt-2">OpenAI checks text and photos before publication. Keep faces and licence plates out of photos.</p>
          </details>
          {submitError && <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">
            <CircleAlert size={17} className="shrink-0 mt-0.5"/><span>{submitError}</span>
          </div>}
          <button type="submit" className="lv-action mt-auto w-full" disabled={busy || !ready}>
            {submitting ? "Checking report…" : "Post to Local Voice"} <ArrowRight size={17}/>
          </button>
        </form>
      )}
    </div>
  );
}
