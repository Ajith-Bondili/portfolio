export default function handler(req, res) {
  const rawCity = req.headers["x-vercel-ip-city"] || "";
  const rawRegion = req.headers["x-vercel-ip-country-region"] || "";
  const rawCountry = req.headers["x-vercel-ip-country"] || "";

  const city = rawCity ? decodeURIComponent(rawCity) : "";
  const region = rawRegion ? decodeURIComponent(rawRegion) : "";
  const country = rawCountry ? decodeURIComponent(rawCountry) : "";

  const parts = [city, region, country].filter(Boolean);
  const greeting = parts.join(", ");

  res.setHeader("Cache-Control", "private, no-store");
  return res.status(200).json({ greeting });
}
