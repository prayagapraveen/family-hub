import type { PickupLocation } from '../types/pickup';

// Offline helpers for pickup locations: extract coordinates from a pasted maps
// link when they're present in the URL (no network / geocoding), and build a
// navigation URL to open the device's maps. Geocoding a typed address is out of
// scope (needs an API) — see docs/pickups-roadmap.md.

export interface ParsedMapLink {
  mapLink: string;
  lat?: number;
  lng?: number;
}

const isLatLng = (lat: number, lng: number): boolean =>
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

/**
 * Parse a pasted Google/Apple Maps URL. Always returns the raw link; adds
 * lat/lng when they can be read from common URL shapes:
 *   - Google `@47.37,8.54,15z`
 *   - `?q=47.37,8.54` / `?query=` / `?ll=` / `?sll=` / `?daddr=`
 *   - Google place `!3d47.37!4d8.54`
 *   - Apple `?ll=47.37,8.54`
 * Shortened links (maps.app.goo.gl) carry no coords offline — link only.
 */
export function parseMapLink(url: string): ParsedMapLink | null {
  const link = url.trim();
  if (!/^https?:\/\//i.test(link)) return null;

  const tryPair = (a: string, b: string): { lat: number; lng: number } | null => {
    const lat = Number(a);
    const lng = Number(b);
    return isLatLng(lat, lng) ? { lat, lng } : null;
  };

  let coords: { lat: number; lng: number } | null = null;

  // @lat,lng
  const at = link.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (at) coords = tryPair(at[1], at[2]);

  // !3dlat!4dlng
  if (!coords) {
    const bang = link.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
    if (bang) coords = tryPair(bang[1], bang[2]);
  }

  // query params: q / query / ll / sll / daddr / destination = lat,lng
  if (!coords) {
    const q = link.match(/[?&](?:q|query|ll|sll|daddr|destination)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i);
    if (q) coords = tryPair(q[1], q[2]);
  }

  return coords ? { mapLink: link, ...coords } : { mapLink: link };
}

/**
 * Build a navigation URL for a location, preferring an explicit map link, then
 * coordinates, then the address/name as a search query. Returns null if there's
 * nothing to open.
 */
export function navUrl(loc: PickupLocation | null | undefined): string | null {
  if (!loc) return null;
  if (loc.mapLink && /^https?:\/\//i.test(loc.mapLink)) return loc.mapLink;
  if (loc.lat != null && loc.lng != null) {
    return `https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}`;
  }
  const q = (loc.address || loc.name || '').trim();
  if (q) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  return null;
}

/** A short human label for a location (name, else address, else the link host). */
export function locationLabel(loc: PickupLocation | null | undefined): string {
  if (!loc) return '';
  if (loc.name?.trim()) return loc.name.trim();
  if (loc.address?.trim()) return loc.address.trim();
  if (loc.mapLink) {
    try {
      return new URL(loc.mapLink).hostname.replace(/^www\./, '');
    } catch {
      return loc.mapLink;
    }
  }
  if (loc.lat != null && loc.lng != null) return `${loc.lat}, ${loc.lng}`;
  return '';
}
