import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export interface WeatherPayload {
  temperatureC: number;
  weatherCode: number;
  label: string;
  icon: string;
  fetchedAt: string;
}

interface CacheEntry {
  expiresAt: number;
  data: WeatherPayload;
}

const WEATHER_CACHE = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 10 * 60 * 1000;

function mapWmoCode(code: number): { label: string; icon: string } {
  if (code === 0) return { label: "Cerah", icon: "wb_sunny" };
  if (code === 1 || code === 2) return { label: "Cerah Berawan", icon: "partly_cloudy_day" };
  if (code === 3 || code === 45 || code === 48) return { label: "Berawan", icon: "cloud" };
  if (code >= 51 && code <= 57) return { label: "Gerimis", icon: "rainy" };
  if (code >= 61 && code <= 67) return { label: "Hujan Ringan", icon: "rainy" };
  if (code >= 80 && code <= 82) return { label: "Hujan", icon: "rainy" };
  if (code >= 95) return { label: "Badai Petir", icon: "thunderstorm" };
  return { label: "Cerah Berawan", icon: "partly_cloudy_day" };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const latRaw = Number(searchParams.get("lat"));
  const lngRaw = Number(searchParams.get("lng"));

  const lat = Number.isFinite(latRaw) ? Math.max(-90, Math.min(90, latRaw)) : -6.2443;
  const lng = Number.isFinite(lngRaw) ? Math.max(-180, Math.min(180, lngRaw)) : 106.8004;
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;

  const cached = WEATHER_CACHE.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json({ success: true, available: true, cached: true, data: cached.data });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code&timezone=Asia%2FJakarta`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json({ success: true, available: false, data: null });
    }

    const json = (await res.json()) as {
      current?: {
        temperature_2m?: number;
        weather_code?: number;
      };
    };

    const temp = json.current?.temperature_2m;
    const code = json.current?.weather_code;

    if (typeof temp !== "number" || typeof code !== "number") {
      return NextResponse.json({ success: true, available: false, data: null });
    }

    const mapped = mapWmoCode(code);
    const payload: WeatherPayload = {
      temperatureC: Math.round(temp),
      weatherCode: code,
      label: mapped.label,
      icon: mapped.icon,
      fetchedAt: new Date().toISOString(),
    };

    WEATHER_CACHE.set(key, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      data: payload,
    });

    return NextResponse.json({ success: true, available: true, cached: false, data: payload });
  } catch {
    return NextResponse.json({ success: true, available: false, data: null });
  } finally {
    clearTimeout(timeoutId);
  }
}
