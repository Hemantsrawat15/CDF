// src/services/api.js
export const API_BASE_URL = "http://localhost:8000";

const endpoints = {
  geospatial: "/files/geospatial",
  images: "/files/images",
  mmsi: "/files/mmsi",
};

export async function fetchFilesByType(type, { limit = 1000, skip = 0 } = {}) {
  const url = `${API_BASE_URL}${endpoints[type]}?limit=${limit}&skip=${skip}`;
  const res = await fetch(url);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to fetch ${type} (${res.status}): ${text}`);
  }
  return res.json();
}