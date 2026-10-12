import { useEffect, useState } from "react";

const currentUrl = () => window.location.pathname + window.location.search + window.location.hash;
export function usePageNavigation() {
  const [url, setUrl] = useState(currentUrl);
  useEffect(() => {
    const update = () => setUrl(currentUrl());
    window.addEventListener("popstate", update);
    window.addEventListener("hashchange", update);
    return () => {
      window.removeEventListener("popstate", update);
      window.removeEventListener("hashchange", update);
    };
  }, []);
  const navigate = (href: string) => {
    if (href !== currentUrl()) window.history.pushState(null, "", href);
    setUrl(currentUrl());
  };
  const parsed = new URL(url, window.location.origin);
  return { navigate, url, isLearn: parsed.pathname.replace(/\/$/, "") === "/learn", topic: parsed.searchParams.get("topic"), hash: parsed.hash.slice(1) };
}
