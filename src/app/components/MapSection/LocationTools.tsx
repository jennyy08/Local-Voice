import { LocateFixed, Search, ArrowUpRight, Landmark } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { findWard, searchAddress, wardFinder, type Address, type Pin, type Ward } from "../../../lib/ottawa";
import { getCivicGuide } from "../../../data/civicGuidance";

type Props = {
  pin: Pin | null;
  onChoose: (place: Address) => void;
  onLocate: () => void;
  locating: boolean;
};

export default function LocationTools({ pin, onChoose, onLocate, locating }: Props) {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<Address[]>([]);
  const [message, setMessage] = useState("");
  const revision = useRef(0);
  useEffect(() => {
    revision.current++;
    setMatches([]);
    setMessage("");
    setQuery("");
  }, [pin]);

  async function search() {
    if (!query.trim()) return;
    const request = ++revision.current;
    setMessage("Searching Ottawa addresses…");
    setMatches([]);
    try {
      const results = await searchAddress(query);
      if (request !== revision.current) return;
      setMatches(results);
      setMessage(results.length ? "Choose a match to place the pin." : "No match. Try a street number and name, or drop a pin manually.");
    } catch {
      if (request === revision.current) setMessage("Search unavailable. You can still drop a pin on the map.");
    }
  }

  return <div className="space-y-2 text-sm">
    <label htmlFor="address-search" className="font-semibold">Search by street address</label>
    <div className="flex gap-2">
      <input id="address-search" type="search" maxLength={100} placeholder="110 Laurier Ave W"
        className="lv-field min-w-0 flex-1" value={query} onChange={e => {
          revision.current++;
          setQuery(e.target.value);
          setMatches([]);
          setMessage("");
        }} onKeyDown={e => {
          if (e.key === "Enter") { e.preventDefault(); search(); }
        }} />
      <button type="button" className="lv-action px-4" disabled={!query.trim()} onClick={search}>
        <Search size={16} aria-hidden />Search
      </button>
    </div>
    <p className="text-xs text-muted-foreground">Search sends this address to the City of Ottawa.</p>
    <div aria-live="polite">
      {message && <p className="text-sm mb-1">{message}</p>}
      {matches.map(place => <button key={place.lat + "," + place.lng} type="button"
        className="block w-full rounded-md px-3 py-2.5 text-left underline bg-secondary mb-1"
        onClick={() => { setQuery(""); onChoose(place); }}>{place.address}</button>)}
    </div>
    <button type="button" onClick={onLocate} disabled={locating}
      className="inline-flex items-center gap-2 font-medium underline underline-offset-4 py-1">
      <LocateFixed size={16}/>{locating ? "Finding your location…" : "Centre map on my location"}
    </button>
  </div>;
}

export function CityOptions({ pin, category }: { pin: Pin | null; category: string }) {
  const [ward, setWard] = useState<Ward | null>(null);
  const [wardMessage, setWardMessage] = useState("");

  const wardRevision = useRef(0);
  const guide = getCivicGuide(category);

  useEffect(() => {
    wardRevision.current++;
    setWard(null);
    setWardMessage("");
  }, [pin]);

  async function lookup() {
    if (!pin) return;
    const request = ++wardRevision.current;
    setWardMessage("Checking ward…");
    try {
      const result = await findWard(pin);
      if (request !== wardRevision.current) return;
      setWard(result);
      setWardMessage(result ? "" : "Confirm the ward with the City.");
    } catch {
      if (request === wardRevision.current) setWardMessage("Ward lookup unavailable. Use the City directory.");
    }
  }

  return <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border bg-card px-5 py-3 text-sm">
    <span className="inline-flex items-center gap-2 font-semibold"><Landmark size={16}/>Ottawa 311</span>
    <a href={guide.action.href} target="_blank" rel="noopener noreferrer"
      className="inline-flex items-center gap-1 underline underline-offset-4">{guide.action.label}<ArrowUpRight size={14}/></a>
    <div className="lg:ml-auto" aria-live="polite">
      {pin && !ward && !wardMessage && <button type="button" onClick={lookup} className="text-left underline underline-offset-4">
        Send pin to Ottawa to find the ward councillor
      </button>}
      {wardMessage && <span>{wardMessage} </span>}
      {ward ? <span>{ward.name} · <a className="underline" href={ward.url} target="_blank" rel="noopener noreferrer">{ward.councillor} ↗</a></span> :
        (!pin || wardMessage) && <a className="underline" href={wardFinder} target="_blank" rel="noopener noreferrer">Ward directory ↗</a>}
    </div>
  </div>;
}
