import sharp from "sharp";

export class ReportError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

const categories = ["Roads", "Lighting", "Waste", "Parks", "Graffiti", "Snow & Ice"];
const unavailable = "We couldn't check your report. Nothing was published. Please try again later.";

function field(value: unknown, max: number) {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new ReportError(400, "Check the title, description and location, then try again.");
  }
  return value.trim();
}

function parseReport(body: any) {
  const { lat, lng, category } = body ?? {};
  if (!categories.includes(category) || !Number.isFinite(lat) || Math.abs(lat) > 90 ||
      !Number.isFinite(lng) || Math.abs(lng) > 180) {
    throw new ReportError(400, "Choose a category and pin the issue on the map.");
  }
  return {
    title: field(body.title, 199),
    description: field(body.description, 1999),
    location: field(body.location, 300),
    category: category as string,
    lat: lat as number,
    lng: lng as number,
  };
}

async function cleanPhoto(value: unknown) {
  if (value == null) return null;
  const invalid = new ReportError(400, "Choose a JPEG, PNG or WebP photo up to 5 MB, or remove it.");
  if (typeof value !== "string" || value.length > 7_000_000 ||
      !/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/]+=*$/.test(value)) throw invalid;
  const bytes = Buffer.from(value.slice(value.indexOf(",") + 1), "base64");
  if (bytes.length > 5 * 1024 * 1024) throw invalid;
  try {
    const image = sharp(bytes, { limitInputPixels: 50_000_000, failOn: "warning" });
    const metadata = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(metadata.format) || (metadata.pages ?? 1) > 1) throw invalid;
    // Publish exactly the pixels checked below, without original EXIF or GPS tags.
    return await image.rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 85 }).toBuffer();
  } catch {
    throw invalid;
  }
}

async function checkContent(text: string, photo: Buffer | null) {
  const key = process.env.OPENAI_MOD_KEY;
  if (!key) throw new ReportError(503, unavailable);
  const input = photo ? [
    { type: "text", text },
    { type: "image_url", image_url: { url: "data:image/jpeg;base64," + photo.toString("base64") } },
  ] : text;
  const response = await fetch("https://api.openai.com/v1/moderations", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
    body: JSON.stringify({ model: "omni-moderation-latest", input }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new ReportError(503, unavailable);
  const data = await response.json();
  const result = data.results?.[0];
  const scores: unknown[] = Object.values(result?.category_scores ?? {});
  if (data.results?.length !== 1 || typeof result?.flagged !== "boolean" ||
      !scores.length || !scores.every(s => typeof s === "number" && s >= 0 && s <= 1)) {
    throw new ReportError(503, unavailable);
  }
  if (result.flagged || scores.some(score => Number(score) >= 0.15)) {
    throw new ReportError(422, "Please revise the report or remove the photo and try again.");
  }
}

export async function reviewReport(body: unknown) {
  const report = parseReport(body);
  const photo = await cleanPhoto((body as { imageBase64?: unknown }).imageBase64);
  await checkContent([report.title, report.description, report.location].join("\n\n"), photo);
  return { report, photo };
}
