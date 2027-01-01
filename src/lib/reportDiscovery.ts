import type { Issue } from "../types/issue";
import type { Pin } from "./ottawa";

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export function findReports(reports: Issue[], query: string, order: string) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const matches = reports.filter(report => {
    const text = normalize([report.title, report.location, report.description, report.category].join(" "));
    return terms.every(term => text.includes(term));
  });
  if (order === "support") matches.sort((a, b) => b.votes - a.votes);
  else {
    const direction = order === "oldest" ? 1 : -1;
    const time = (report: Issue) => report.createdAt?.toDate?.().getTime() ?? 0;
    matches.sort((a, b) => direction * (time(a) - time(b)));
  }
  return matches;
}

function metresBetween(a: Pin, b: Pin) {
  const radians = Math.PI / 180;
  const lat = Math.sin((b.lat - a.lat) * radians / 2);
  const lng = Math.sin((b.lng - a.lng) * radians / 2);
  const h = lat ** 2 + Math.cos(a.lat * radians) * Math.cos(b.lat * radians) * lng ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

export function nearbyReports(reports: Issue[], pin: Pin) {
  return reports
    .filter(report => report.status !== "Resolved")
    .map(report => ({ report, metres: metresBetween(pin, report) }))
    .filter(match => match.metres <= 150)
    .sort((a, b) => a.metres - b.metres)
    .slice(0, 3);
}

export function requestText(report: Issue) {
  const pin = [report.lat, report.lng].map(value => value.toFixed(5)).join(", ");
  return [
    report.title,
    report.location ? report.location + " (" + pin + ")" : pin,
    report.description,
  ].join("\n\n");
}
