import MapView from "./MapView";
import ReportForm from "./ReportForm";
import { CityOptions } from "./LocationTools";
import { Phone } from "lucide-react";

export default function MapSection(props: React.ComponentProps<typeof MapView> & React.ComponentProps<typeof ReportForm>) {
  return (
    <section id="map" aria-labelledby="report-heading" className="bg-secondary px-4 py-7 sm:px-6 lg:py-8 scroll-mt-14">
      <div className="max-w-6xl mx-auto">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="report-heading" className="font-display text-3xl sm:text-4xl tracking-tight">Report an issue</h2>
            <p className="mt-2 text-sm text-muted-foreground">Posts are public. Contact Ottawa 311 separately for service.</p>
          </div>
          <a href="tel:911" className="inline-flex items-center gap-2 text-sm font-medium">
            <Phone size={15}/>Immediate danger? <span className="underline underline-offset-4">Call 911</span>
          </a>
        </div>
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="grid lg:grid-cols-[minmax(0,1.35fr)_minmax(440px,1fr)]">
            <div className={props.confirmedPin || props.reportSubmitted ? "hidden lg:grid" : "grid"}>
              <MapView
                locatingUser={props.locatingUser}
                mapCenter={props.mapCenter}
                userLocation={props.userLocation}
                visibleIssues={props.visibleIssues}
                draftPin={props.draftPin}
                filterCategory={props.filterCategory}
                setFilterCategory={props.setFilterCategory}
                RecenterMap={props.RecenterMap}
                MapClickHandler={props.MapClickHandler}
                handleMapClick={props.handleMapClick}
                youAreHereIcon={props.youAreHereIcon}
                categoryDivIcon={props.categoryDivIcon}
                draftPinIcon={props.draftPinIcon}
              />
            </div>
            <ReportForm
              reports={props.reports}
              onOpenReport={props.onOpenReport}
              startAnother={props.startAnother}
              clearError={props.clearError}
              reportSubmitted={props.reportSubmitted}
              submitting={props.submitting}
              submitError={props.submitError}
              reportForm={props.reportForm}
              setReportForm={props.setReportForm}
              draftPin={props.draftPin}
              chooseAddress={props.chooseAddress}
              locateUser={props.locateUser}
              locatingUser={props.locatingUser}
              confirmedPin={props.confirmedPin}
              setConfirmedPin={props.setConfirmedPin}
              handleReport={props.handleReport}
              photoDataUrl={props.photoDataUrl}
              setPhotoFile={props.setPhotoFile}
              setPhotoDataUrl={props.setPhotoDataUrl}
              handlePhotoChange={props.handlePhotoChange}
              convertingPhoto={props.convertingPhoto}
            />
          </div>
          <CityOptions pin={props.draftPin} category={props.reportForm.category} />
        </div>
      </div>
    </section>
  );
}
