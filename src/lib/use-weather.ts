"use client";

import { useEffect, useState } from "react";
import type { WeatherInfo } from "./types";

const clientWeatherCache = new Map<string, { expiresAt: number; data: WeatherInfo | null }>();
const CLIENT_TTL_MS = 5 * 60 * 1000;

export function useWeather(lat: number, lng: number): {
  weather: WeatherInfo | null;
  loading: boolean;
} {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const [state, setState] = useState<{ key: string; data: WeatherInfo | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const existing = clientWeatherCache.get(key);

    if (existing && existing.expiresAt > Date.now()) {
      Promise.resolve().then(() => {
        if (!cancelled) {
          setState({ key, data: existing.data });
        }
      });
      return () => {
        cancelled = true;
      };
    }

    fetch(`/api/weather?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`)
      .then((res) => res.json())
      .then((json: { available?: boolean; data?: WeatherInfo | null }) => {
        if (cancelled) return;
        const data = json.available && json.data ? json.data : null;
        clientWeatherCache.set(key, { expiresAt: Date.now() + CLIENT_TTL_MS, data });
        setState({ key, data });
      })
      .catch(() => {
        if (cancelled) return;
        setState({ key, data: null });
      });

    return () => {
      cancelled = true;
    };
  }, [key, lat, lng]);

  const currentData = state?.key === key ? state.data : null;
  const isLoading = state?.key !== key;

  return { weather: currentData, loading: isLoading };
}
