import { useEffect, useState, useRef, type FormEvent, type ChangeEvent } from "react";
import L from "leaflet";
//@ts-ignore
import "leaflet/dist/leaflet.css";
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  limit as fsLimit,
  doc,
  getDoc,
  deleteDoc,
  writeBatch,
  increment,
  serverTimestamp,
} from "firebase/firestore";
import heic2any from "heic2any";

import { onAuthStateChanged, signInAnonymously, type User } from "firebase/auth";

import { Toaster, toast } from "sonner";

import { db, auth } from "../lib/firebase";
import { submitReport } from "../lib/moderation";
import {
  MapPin, Camera, Phone, BookOpen, Search, Menu, X,
  Mail, CheckCircle, Clock, AlertCircle, ChevronRight,
  Building2, ExternalLink, ThumbsUp, Moon, Sun, Bookmark, BookmarkCheck,
} from "lucide-react";

import { CONTACTS } from "../data/contacts";
import { usePageNavigation } from "../hooks/usePageNavigation";
import LearnPage from "./components/LearnPage";
import {
    CATEGORY_CONFIG,
    STATUS_CONFIG,
    NAV_LINKS,
    OTTAWA_CENTER,
} from "../data/constants";

import { useFollowedReports } from "../hooks/useFollowedReports";
import type { Issue } from "../types/issue";
import Navbar from "./components/Navbar";
import Hero from "./components/hero";
import Directory from "./components/Directory/DirectorySection";
import Footer from "./components/Footer";
import LearnSection from "./components/LearnSection";
import IssuesSection from "./components/IssuesSection/IssuesSection"
import IssueModal from "./components/IssuesSection/IssueModal"
import MapSection from "./components/MapSection/MapSection"

// ── Data ─────────────────────────────────────────────────────────────────────

// Seed data used to populate Firestore the very first time the "reports"
// collection is empty (e.g. a brand new Firebase project). After that,
// Firestore is the single source of truth shared by every visitor.

// ── Leaflet helpers ────────────────────────────────────────────────────────

// Builds a colored circular pin matching the app's existing marker look,
// using a plain divIcon since Leaflet can't render React components as markers directly.
function categoryDivIcon(color: string, opts?: { dashed?: boolean }) {
  return L.divIcon({
    className: "",
    html: `<div style="
      width: 22px; height: 22px; border-radius: 9999px;
      background:${color}; border:2px solid ${opts?.dashed ? "transparent" : "white"};
      ${opts?.dashed ? `outline: 2px dashed ${color}; outline-offset: 2px;` : ""}
      box-shadow: 0 1px 4px rgba(0,0,0,0.35);
    "></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -11],
  });
}

const youAreHereIcon = L.divIcon({
  className: "",
  html: `<div style="
    width: 16px; height: 16px; border-radius: 9999px;
    background:#0B1F3A; border:3px solid #F2EDE4;
    box-shadow: 0 1px 4px rgba(0,0,0,0.4);
  "></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

const draftPinIcon = categoryDivIcon("#F2A73B", { dashed: true });

// Recenters the map whenever `center` changes (e.g. once geolocation resolves).
function RecenterMap({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center);
    const resize = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    resize.observe(map.getContainer());
    return () => resize.disconnect();
  }, [center, map]);
  return null;
}

// Listens for map clicks so a resident can drop a pin to start a new report.
function MapClickHandler({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

// ── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  const page = usePageNavigation();
  const [searchCenter, setSearchCenter] = useState<[number, number] | null>(null);
  const [activeSection, setActiveSection] = useState(page.isLearn ? "learn" : "home");
  const [menuOpen, setMenuOpen] = useState(false);
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [contactSearch, setContactSearch] = useState("");
  const [reportForm, setReportForm] = useState({
    title: "",
    category: "Roads",
    description: "",
    location: "",
  });
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [votes, setVotes] = useState<Record<string, boolean>>({});
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const pendingReactions = useRef(new Set<string>());
  const [darkMode, setDarkMode] = useState(false);
  const following = useFollowedReports();
  const savedIssueIds = following.ids;
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Community-submitted reports, live-synced from Firestore so every visitor
  // sees the same shared feed in real time (not just their own browser).
  const [issues, setIssues] = useState<Issue[]>([]);
  const [issuesLoading, setIssuesLoading] = useState(true);

  // Real map state: user's live location, and the draft pin they drop to report a new issue.
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [locatingUser, setLocatingUser] = useState(false);
  const [draftPin, setDraftPin] = useState<{ lat: number; lng: number } | null>(null);

  // Detail modal: which report (if any) is currently expanded for a closer look.
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);

  // Report id pulled from a shared ?report=<id> link, opened once the feed loads.
  const [pendingSharedId, setPendingSharedId] = useState<string | null>(null);
  

  // Photo attached to the report currently being drafted. We keep the raw
  // File for uploading to Firebase Storage, plus a data URL just for the
  // in-form preview.
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [convertingPhoto, setConvertingPhoto] = useState(false);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setCurrentUser(null);
        setIsAdmin(false);
        // No one signed in yet (first visit) — sign them in anonymously,
        // invisibly, so every visitor has a stable uid without any UI.
        await signInAnonymously(auth);
        return; // onAuthStateChanged will fire again with the new anon user
      }
      setCurrentUser(user);

      // Check if this uid is in the admin collection (i.e. it's you,
      // signed in with your real email/password account, not anonymous).
      try {
        const adminDoc = await getDoc(doc(db, "admins", user.uid));
        setIsAdmin(adminDoc.exists());
      } catch {
        setIsAdmin(false);
      }
    });
    return () => unsubscribe();
  }, []);


  useEffect(() => {
    const storedTheme = window.localStorage.getItem("localvoice-theme");
    const storedDraft = window.localStorage.getItem("localvoice-report-form");

    if (storedTheme) {
      setDarkMode(storedTheme === "dark");
    } else {
      setDarkMode(window.matchMedia("(prefers-color-scheme: dark)").matches);
    }

    if (storedDraft) {
      try {
        const draft = JSON.parse(storedDraft);
        // A restored draft has no confirmed public pin. Ask for a fresh location.
        setReportForm({
          title: typeof draft.title === "string" ? draft.title : "",
          category: Object.hasOwn(CATEGORY_CONFIG, draft.category) ? draft.category : "Roads",
          description: typeof draft.description === "string" ? draft.description : "",
          location: "",
        });
      } catch {
        // Ignore invalid saved draft
      }
    }
  }, []);

  // Device location only moves the map. It never becomes a public pin.
  const locateUser = () => {
    if (!navigator.geolocation) {
      toast.error("Location is unavailable. Search an address or drop a pin.");
      return;
    }
    setLocatingUser(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        setSearchCenter(null);
        setLocatingUser(false);
      },
      () => {
        setLocatingUser(false);
        toast.error("Couldn’t find your location. Search an address or drop a pin.");
      },
      { timeout: 8000 }
    );
  };

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    window.localStorage.setItem("localvoice-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    const { title, description, category } = reportForm;
    window.localStorage.setItem("localvoice-report-form", JSON.stringify({ title, description, category }));
  }, [reportForm.title, reportForm.description, reportForm.category]);

  // Follow only this account's private markers, including changes in other tabs.
  useEffect(() => {
    setVotes({});
    setFlags({});
    if (!currentUser) return;
    const watch = (kind: "support" | "flags", update: (values: Record<string, boolean>) => void) =>
      onSnapshot(collection(db, "residents", currentUser.uid, kind), snapshot => {
        update(Object.fromEntries(snapshot.docs.map(marker => [marker.id, true])));
      }, () => toast.error("Couldn't load your activity. Refresh to try again."));
    const stopVotes = watch("support", setVotes);
    const stopFlags = watch("flags", setFlags);
    return () => {
      stopVotes();
      stopFlags();
    };
  }, [currentUser]);

  // Subscribe to the shared "reports" collection in Firestore so every
  // visitor sees the same live feed. Only the server creates reports.
  useEffect(() => {
    const reportsQuery = query(collection(db, "reports"), orderBy("createdAt", "desc"), fsLimit(200));

    const unsubscribe = onSnapshot(
      reportsQuery,
      (snapshot) => {
        const live: Issue[] = snapshot.docs.map((doc) => {
          const data = doc.data() as Omit<Issue, "id">;
          return { id: doc.id, ...data };
        });
        setIssues(live);
        setIssuesLoading(false);
      },
      (err) => {
        console.error("Failed to load reports from Firestore:", err);
        setIssuesLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Shared links look like /?report=<id>. Capture the id on first load, then
  // open that report once the live feed has arrived from Firestore.
  useEffect(() => {
    const sharedId = new URLSearchParams(window.location.search).get("report");
    if (sharedId) setPendingSharedId(sharedId);
  }, []);

  useEffect(() => {
    if (!pendingSharedId || issues.length === 0) return;
    const match = issues.find((issue) => issue.id === pendingSharedId);
    if (match) {
      setSelectedIssue(match);
      setActiveSection("issues");
    }
    // Clear either way so we don't retry on every feed update.
    setPendingSharedId(null);
  }, [pendingSharedId, issues]);

  // Close the detail modal on Escape, and lock body scroll while it's open.
  useEffect(() => {
    if (!selectedIssue) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedIssue(null);
    };
    window.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [selectedIssue]);

  const navigate = (href: string) => {
    setMenuOpen(false);
    if (href === page.url) {
      if (page.hash) document.getElementById(page.hash)?.scrollIntoView({ behavior: "instant" });
      else window.scrollTo({ top: 0, behavior: "instant" });
    }
    page.navigate(href);
  };
  const scrollTo = (id: string) => {
    navigate(id === "learn" ? "/learn" : id === "home" ? "/" : `/#${id}`);
    if (!page.isLearn && id !== "learn") {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    }
  };
  useEffect(() => {
    setActiveSection(page.isLearn ? "learn" : page.hash || "home");
    setMenuOpen(false);
    document.title = page.isLearn ? "Learn about Ottawa | Local Voice" : "Local Voice | Ottawa";
    const frame = requestAnimationFrame(() => {
      if (page.isLearn) {
        const heading = document.getElementById(page.hash === "guide" ? "guide-heading" : "learn-heading");
        heading?.focus({ preventScroll: true });
        if (page.hash === "guide") document.getElementById("guide")?.scrollIntoView({ behavior: "instant" });
        else window.scrollTo({ top: 0, behavior: "instant" });
      } else if (page.hash) {
        document.getElementById(page.hash)?.scrollIntoView({ behavior: "instant" });
      } else window.scrollTo({ top: 0, behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [page.url]);

  const changeReaction = async (id: string, kind: "support" | "flags") => {
    if (!currentUser || currentUser.uid !== auth.currentUser?.uid) {
      toast.error("Please wait for sign-in and try again.");
      return;
    }
    const key = [currentUser.uid, kind, id].join("/");
    if (pendingReactions.current.has(key)) return;
    pendingReactions.current.add(key);
    try {
      const marker = doc(db, "residents", currentUser.uid, kind, id);
      const report = doc(db, "reports", id);
      const batch = writeBatch(db);
      if (kind === "support" && votes[id]) {
        batch.delete(marker);
        batch.update(report, { votes: increment(-1) });
      } else {
        batch.set(marker, { createdAt: serverTimestamp() });
        const field = kind === "support" ? "votes" : "flagCount";
        batch.update(report, { [field]: increment(1) });
      }
      await batch.commit();
    } catch {
      toast.error(kind === "support" ? "Couldn't update your support. Try again." : "Couldn't report this post. Try again.");
    } finally {
      pendingReactions.current.delete(key);
    }
  };

  const handleVote = (issue: Issue) => changeReaction(issue.id, "support");
  const handleFlag = (issue: Issue) => changeReaction(issue.id, "flags");

  const toggleSavedIssue = (id: string) => {
    following.toggle(id, following.followedReports.find(issue => issue.id === id) ?? issues.find(issue => issue.id === id));
  };

  const handleDelete = async (issueId: string) => {
    if (!window.confirm("Delete this public report and its attached photo? This cannot be undone.")) return;
    try {
      await deleteDoc(doc(db, "reports", issueId));
      toast.success("Report removed. Attached photos are removed in the background.");
      setSelectedIssue(null);
    } catch (err) {
      console.error("Failed to delete report:", err);
      toast.error("Couldn’t delete this report. Check your connection and try again.");
    }
  };

  // Called when a resident clicks anywhere on the map: drops a draft pin and
  // reverse-geocodes it into a readable address for the report form.
  const [confirmedPin, setConfirmedPin] = useState(false);
  const pinRevision = useRef(0);
  const chooseAddress = ({ lat, lng, address }: { lat: number; lng: number; address: string }) => {
    pinRevision.current++;
    setConfirmedPin(false);
    setDraftPin({ lat, lng });
    setSearchCenter([lat, lng]);
    setReportForm(p => ({ ...p, location: address }));
    setSubmitError(null);
  };
  const handleMapClick = (lat: number, lng: number) => {
    if (submitting || confirmedPin || reportSubmitted) return;
    const revision = ++pinRevision.current;
    setConfirmedPin(false);
    setSubmitError(null);
    setDraftPin({ lat, lng });
    setReportForm((p) => ({ ...p, location: "Locating address…" }));

    fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`, { signal: AbortSignal.timeout(7000) })
      .then((r) => r.json())
      .then((data) => {
        if (revision !== pinRevision.current) return;
        const address = data?.display_name
          ? data.display_name.split(",").slice(0, 2).join(",").trim()
          : `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        setReportForm((p) => ({ ...p, location: address }));
      })
      .catch(() => {
        if (revision !== pinRevision.current) return;
        setReportForm((p) => ({ ...p, location: `${lat.toFixed(5)}, ${lng.toFixed(5)}` }));
      });
  };

  // Keeps the raw File for uploading later, and builds a quick local preview URL.
  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
  let file = e.target.files?.[0];
  if (!file) {
    setPhotoFile(null);
    setPhotoDataUrl(null);
    return;
  }

  // iPhones default to HEIC, which most non-Safari browsers can't render
  // in <img>. Convert to JPEG client-side before it ever reaches Storage,
  // so every visitor — not just the poster — can see the photo.
    const isHeic = file.type === "image/heic" || file.name.toLowerCase().endsWith(".heic");
    if (isHeic) {
      setConvertingPhoto(true);
      try {
        const converted = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.85 });
        const jpegBlob = Array.isArray(converted) ? converted[0] : converted;
        file = new File(
          [jpegBlob],
          file.name.replace(/\.heic$/i, ".jpg"),
          { type: "image/jpeg" }
        );
      } catch {
        setSubmitError("Unable to convert the photo. Please choose a JPEG, PNG or WebP.");
        return;
      } finally {
        setConvertingPhoto(false);
      }
    }

    if (file.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setSubmitError("Choose a JPEG, PNG or WebP up to 5 MB. The selected file couldn’t be attached.");
      return;
    }
    setSubmitError(null);
    setPhotoFile(file);
    setPhotoDataUrl(URL.createObjectURL(file));
  };

  useEffect(() => {
    if (!photoDataUrl) return;
    return () => URL.revokeObjectURL(photoDataUrl);
  }, [photoDataUrl]);

  const handleReport = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || convertingPhoto) return;
    setSubmitError(null);
    if (!draftPin || !confirmedPin || !reportForm.location.trim() || reportForm.location === "Locating address…") {
      setSubmitError("Choose the issue location and confirm the public pin before posting.");
      return;
    }
    setSubmitting(true);
    try {
      await submitReport(reportForm, draftPin, photoFile);
      setReportSubmitted(true);
      setReportForm({ title: "", category: "Roads", description: "", location: "" });
      pinRevision.current++;
      setDraftPin(null);
      setConfirmedPin(false);
      setPhotoFile(null);
      setPhotoDataUrl(null);
    } catch (err) {
      console.error("Failed to submit report:", err);
      setSubmitError(err instanceof Error && !(err instanceof TypeError) ? err.message : "Couldn’t confirm publication. Check the feed before retrying.");
    } finally {
      setSubmitting(false);
    }
  };

  const visibleIssues =
    filterCategory === "All" ? issues : issues.filter((i) => i.category === filterCategory);

  const visibleContacts = CONTACTS.filter(
    (c) =>
      c.name.toLowerCase().includes(contactSearch.toLowerCase()) ||
      c.role.toLowerCase().includes(contactSearch.toLowerCase())
  );

  const mapCenter = searchCenter ?? userLocation ?? OTTAWA_CENTER;

  // Keep the modal in sync with the live Firestore feed — selectedIssue is
  // just "which report is open," the actual data (like vote count) always
  // comes from the current `issues` list so it updates in real time.
  const modalIssue = selectedIssue
    ? following.followedReports.find((i) => i.id === selectedIssue.id) ?? issues.find((i) => i.id === selectedIssue.id) ?? selectedIssue
    : null;

  const issuesFiledCount = issues.length;
  const resolvedCount = issues.filter((issue) => issue.status === "Resolved").length;
  const openReportsCount = issues.filter((issue) => issue.status === "Open").length;
  const communitySupportsCount = issues.reduce(
    (total, issue) => total + (Number(issue.votes) || 0),
    0
  );

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <Navbar
        activeSection={activeSection}
        menuOpen={menuOpen}
        setMenuOpen={setMenuOpen}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        scrollTo={scrollTo}
      />
      {page.isLearn ? <LearnPage topicId={page.topic} navigate={navigate} /> : <>
      <Hero
        scrollTo={scrollTo}
        issuesFiledCount={issuesFiledCount}
        resolvedCount={resolvedCount}
        communitySupportsCount={communitySupportsCount}
      />
      
      <MapSection 
          // MapView props
          locatingUser={locatingUser}
          mapCenter={mapCenter}
          userLocation={userLocation}
          visibleIssues={visibleIssues}
          draftPin={draftPin}
          filterCategory={filterCategory}
          setFilterCategory={setFilterCategory}
          RecenterMap={RecenterMap}
          MapClickHandler={MapClickHandler}
          handleMapClick={handleMapClick}
          youAreHereIcon={youAreHereIcon}
          categoryDivIcon={categoryDivIcon}
          draftPinIcon={draftPinIcon}
          
          // ReportForm props
          reportSubmitted={reportSubmitted}
          startAnother={() => setReportSubmitted(false)}
          clearError={() => setSubmitError(null)}
          submitting={submitting}
          submitError={submitError}
          reportForm={reportForm}
          setReportForm={setReportForm}
          chooseAddress={chooseAddress}
          locateUser={locateUser}
          confirmedPin={confirmedPin}
          setConfirmedPin={setConfirmedPin}
          handleReport={handleReport}
          photoDataUrl={photoDataUrl}
          setPhotoFile={setPhotoFile}
          setPhotoDataUrl={setPhotoDataUrl}
          convertingPhoto={convertingPhoto}
          handlePhotoChange={handlePhotoChange}
        />

      <IssuesSection 
        filterCategory={filterCategory}
        setFilterCategory={setFilterCategory}
        filterStatus={filterStatus}
        setFilterStatus={setFilterStatus}
        savedIssueIds={savedIssueIds}
        issuesLoading={issuesLoading}
        visibleIssues={visibleIssues}
        votes={votes}
        setSelectedIssue={setSelectedIssue}
        toggleSavedIssue={toggleSavedIssue}
        handleVote={handleVote}
        openReportsCount={openReportsCount}
        communitySupportsCount={communitySupportsCount}
        showSavedOnly={showSavedOnly}
        setShowSavedOnly={setShowSavedOnly}
        followedReports={following.followedReports}
        unreadIds={following.unreadIds}
        followedLoading={following.loading}
        followedError={following.error}
        storageError={following.storageError}
        unavailableIds={following.unavailableIds}
      />

      <LearnSection navigate={navigate} />

      <Directory contactSearch={contactSearch} setContactSearch={setContactSearch} visibleContacts={visibleContacts} />
      
      </>}
      <Footer scrollTo={scrollTo} isAdmin={isAdmin} />
      
      <IssueModal
        key={modalIssue?.id ?? 'closed'}
        modalIssue={modalIssue}
        onTimelineRead={following.markRead}
        onLearn={() => navigate("/learn?topic=report")}
        setSelectedIssue={setSelectedIssue}
        savedIssueIds={savedIssueIds}
        toggleSavedIssue={toggleSavedIssue}
        votes={votes}
        handleVote={handleVote}
        isAdmin={isAdmin}
        handleDelete={handleDelete}
        currentUserUid={currentUser?.uid}
        flagged={!!modalIssue && !!flags[modalIssue.id]}
        handleFlag={handleFlag}
      />

      <Toaster position="bottom-center" />
    </div>
  );
}