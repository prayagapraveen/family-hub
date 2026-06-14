import { parseMapLink, navUrl, locationLabel } from '../../src/utils/mapLink';
import { recentLocations } from '../../src/utils/pickupTemplates';
import type { PickupTask } from '../../src/types/pickup';

describe('parseMapLink', () => {
  it('extracts coords from an @lat,lng Google URL', () => {
    expect(parseMapLink('https://www.google.com/maps/@47.3769,8.5417,15z')).toMatchObject({ lat: 47.3769, lng: 8.5417 });
  });

  it('extracts coords from a ?q=lat,lng query', () => {
    expect(parseMapLink('https://maps.google.com/?q=47.3769,8.5417')).toMatchObject({ lat: 47.3769, lng: 8.5417 });
  });

  it('extracts coords from a !3d!4d place URL', () => {
    expect(parseMapLink('https://www.google.com/maps/place/X/data=!3d47.37!4d8.54')).toMatchObject({ lat: 47.37, lng: 8.54 });
  });

  it('stores the link only when no coords are present (shortened link)', () => {
    const r = parseMapLink('https://maps.app.goo.gl/abc123');
    expect(r).toEqual({ mapLink: 'https://maps.app.goo.gl/abc123' });
  });

  it('rejects non-URLs', () => {
    expect(parseMapLink('Zurich Airport')).toBeNull();
  });
});

describe('navUrl precedence', () => {
  it('prefers the raw map link', () => {
    expect(navUrl({ mapLink: 'https://maps.app.goo.gl/x', lat: 1, lng: 2, address: 'A' })).toBe('https://maps.app.goo.gl/x');
  });
  it('falls back to coordinates', () => {
    expect(navUrl({ lat: 47.37, lng: 8.54 })).toBe('https://www.google.com/maps/search/?api=1&query=47.37,8.54');
  });
  it('falls back to an address query', () => {
    expect(navUrl({ address: 'Zurich Airport' })).toBe('https://www.google.com/maps/search/?api=1&query=Zurich%20Airport');
  });
  it('returns null when empty', () => {
    expect(navUrl(null)).toBeNull();
    expect(navUrl({})).toBeNull();
  });
});

describe('locationLabel', () => {
  it('prefers name, then address, then host', () => {
    expect(locationLabel({ name: 'School', address: 'A' })).toBe('School');
    expect(locationLabel({ address: 'Main St 1' })).toBe('Main St 1');
    expect(locationLabel({ mapLink: 'https://www.google.com/maps/x' })).toBe('google.com');
  });
});

describe('recentLocations', () => {
  const p = (id: string, createdAt: string, name: string): PickupTask => ({
    id, familyId: 'f', name: 'x', date: '2026-06-10', time: null, direction: 'pickup',
    assigneeMemberId: 'm', subjectMemberId: null, subjectText: null, labelId: null,
    location: { name }, reminderMinutes: null, notes: null, status: 'pending',
    createdBy: null, updatedBy: null, createdAt, updatedAt: createdAt,
  });
  it('returns distinct locations, most recent first', () => {
    const r = recentLocations([
      p('1', '2026-06-01', 'School'),
      p('2', '2026-06-03', 'Airport'),
      p('3', '2026-06-02', 'School'),
    ]);
    expect(r.map((l) => l.name)).toEqual(['Airport', 'School']);
  });
});
