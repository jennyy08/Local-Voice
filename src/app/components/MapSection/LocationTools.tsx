import { useEffect, useRef, useState } from "react";
import { findWard, searchAddress, wardFinder, type Address, type Pin, type Ward } from "../../../lib/ottawa";
import { getCivicGuide } from "../../../data/civicGuidance";

type Props = {
  pin: Pin | null;
  category: string;
  onChoose: (place: Address) => void;
  onLocate: () => void;
  locating: boolean;
};

export default function LocationTools({ pin, category, onChoose, onLocate, locating }: Props) {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<Address[]>([]);
  const [message, setMessage] = useState("");
  const [ward, setWard] = useState<Ward | null>(null);
  const [wardMessage, setWardMessage] = useState("");
  const revision = useRef(0);
  const wardRevision = useRef(0);
  const guide = getCivicGuide(category);

  useEffect(() => {
    revision.current++;
    wardRevision.current++;
    setMatches([]);
    setMessage("");
    setWard(null);
    setWardMessage("");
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

  return <div className="space-y-2 text-sm">
    <label htmlFor="address-search" className="font-semibold">Find an Ottawa address</label>
    <div className="flex gap-2">
      <input id="address-search" type="search" maxLength={100} placeholder="110 Laurier Ave W"
        className="w-full min-w-0 px-3 py-2 rounded-sm border border-border bg-secondary"
        value={query} onChange={e => {
          revision.current++;
          setQuery(e.target.value);
          setMatches([]);
          setMessage("");
        }} onKeyDown={e => {
          if (e.key === "Enter") { e.preventDefault(); search(); }
        }} />
      <button type="button" className="rounded-sm px-3 bg-primary text-primary-foreground disabled:opacity-50"
        disabled={!query.trim()} onClick={search}>Search</button>
    </div>
    <p className="text-xs text-muted-foreground">Search sends the address to the City of Ottawa. For intersections, tap the map.</p>
    <p role="status" className="text-xs">{message}</p>
    {matches.map(place => <button key={place.lat + "," + place.lng} type="button"
      className="block text-left underline" onClick={() => {
        setQuery("");
        onChoose(place);
      }}>{place.address}</button>)}
    <button type="button" onClick={onLocate} disabled={locating} className="underline">
      {locating ? "Finding location…" : "Use my location to centre the map"}
    </button>
    <div className="rounded-sm border border-border p-3 space-y-2 bg-secondary">
      <p className="font-semibold">Need City service?</p>
      <a href={guide.action.href} target="_blank" rel="noopener noreferrer" className="block underline">{guide.action.label} ↗</a>
      <p className="text-xs">Posting here doesn’t send a request to 311. You can use City services without posting.</p>
      {pin && !ward && <button type="button" className="underline text-left" onClick={lookup}>
        Send this pin to Ottawa to find the ward councillor
      </button>}
      <div aria-live="polite">
        {wardMessage && <p>{wardMessage}</p>}
        {ward && <p>{ward.name} · <a className="underline" href={ward.url} target="_blank" rel="noopener noreferrer">{ward.councillor} ↗</a></p>}
        {!ward && <a href={wardFinder} target="_blank" rel="noopener noreferrer" className="underline">City ward directory ↗</a>}
      </div>
    </div>
  </div>;
}
