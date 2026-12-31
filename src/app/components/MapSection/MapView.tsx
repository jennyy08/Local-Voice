import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { CATEGORY_CONFIG } from "../../../data/constants";

// Make sure your Issue type perfectly matches the one from IssuesSection!
type Issue = {
  id: string;
  category: string;
  status: string;
  title: string;
  date: string;
  lat: number;
  lng: number;
};

type MapViewProps = {
  locatingUser: boolean;
  mapCenter: [number, number];
  userLocation: [number, number] | null;
  visibleIssues: Issue[];
  draftPin: { lat: number; lng: number } | null;
  filterCategory: string;
  setFilterCategory: (category: string) => void;
  // Passing these down from wherever they were originally defined
  RecenterMap: any; 
  MapClickHandler: any; 
  handleMapClick: any;
  youAreHereIcon: any;
  categoryDivIcon: any;
  draftPinIcon: any;
};

export default function MapView({
  locatingUser,
  mapCenter,
  userLocation,
  visibleIssues,
  draftPin,
  filterCategory,
  setFilterCategory,
  RecenterMap,
  MapClickHandler,
  handleMapClick,
  youAreHereIcon,
  categoryDivIcon,
  draftPinIcon,
}: MapViewProps) {
  return (
    <div className="relative isolate h-[228px] sm:h-[310px] overflow-hidden bg-[#E8E2D8] lg:h-auto lg:min-h-[460px]">
      {locatingUser && (
        <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-[#E8E2D8]">
          <p className="font-mono text-xs text-muted-foreground tracking-widest uppercase">
            Finding your location…
          </p>
        </div>
      )}

      <MapContainer center={mapCenter} zoom={13} scrollWheelZoom={false} style={{ width: "100%", height: "100%" }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <RecenterMap center={mapCenter} />
        <MapClickHandler onMapClick={handleMapClick} />

        {userLocation && (
          <Marker position={userLocation} icon={youAreHereIcon}>
            <Popup>You are here</Popup>
          </Marker>
        )}

        {visibleIssues.map((issue) => {
          const cfg = CATEGORY_CONFIG[issue.category] || { color: "#555", bg: "#eee" };
          return (
            <Marker key={issue.id} position={[issue.lat, issue.lng]} icon={categoryDivIcon(cfg.color)}>
              <Popup>
                <p className="text-xs font-semibold leading-tight mb-1">{issue.title}</p>
                <p className="text-[11px] font-mono text-muted-foreground">
                  {issue.category} · {issue.status}
                </p>
                <p className="text-[11px] font-mono text-muted-foreground">{issue.date}</p>
              </Popup>
            </Marker>
          );
        })}

        {draftPin && (
          <Marker position={[draftPin.lat, draftPin.lng]} icon={draftPinIcon}>
            <Popup>Your proposed location</Popup>
          </Marker>
        )}
      </MapContainer>

      <div className="absolute right-3 top-3 z-[1000]">
        <select aria-label="Filter map by category" value={filterCategory}
          onChange={e => setFilterCategory(e.target.value)}
          className="rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground shadow-sm">
          <option value="All">All issues</option>
          {Object.keys(CATEGORY_CONFIG).map(category => <option key={category}>{category}</option>)}
        </select>
      </div>
      <div className="pointer-events-none absolute bottom-5 left-3 z-[1000] flex gap-3 rounded-lg bg-white/95 px-3 py-2 text-xs font-medium text-slate-800 shadow-sm">
        <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-[#DC4E28]" />Reports</span>
        {userLocation && <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-[#0B1F3A]" />You</span>}
        {draftPin && <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full border-2 border-dashed border-[#BC7200]" />Your pin</span>}
      </div>
    </div>
  );
}
