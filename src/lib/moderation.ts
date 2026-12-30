import { auth, useEmulators } from "./firebase";

// A demo session must never fall through to the production function.
const endpoint = useEmulators
  ? "http://127.0.0.1:5001/demo-localvoice/us-central1/moderateContent"
  : import.meta.env.VITE_MODERATION_FUNCTION_URL;

function readPhoto(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reader.onabort = () => reject(new Error("Could not read the photo. Choose another file."));
    reader.readAsDataURL(file);
  });
}

export async function submitReport(
  form: { title: string; category: string; description: string; location: string },
  pin: { lat: number; lng: number },
  photo: File | null,
) {
  if (!endpoint) {
    throw new Error("Report submission is unavailable here. Your draft is saved in this browser.");
  }
  const user = auth.currentUser;
  if (!user) throw new Error("Please wait a moment and try again.");
  if (photo && photo.size > 5 * 1024 * 1024) {
    throw new Error("Choose a photo up to 5 MB or remove the photo.");
  }
  const imageBase64 = photo ? await readPhoto(photo) : null;
  const token = await user.getIdToken();
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify({ ...form, ...pin, imageBase64 }),
  });
  const data = await response.json();
  if (response.status !== 201 || !data?.reportId) {
    throw new Error(data?.error || "Couldn't confirm publication. Check the feed before retrying.");
  }
}
