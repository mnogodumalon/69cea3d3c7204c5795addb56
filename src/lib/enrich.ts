import type { EnrichedRechnungsverwaltung } from '@/types/enriched';
import type { Kundenverwaltung, Rechnungsverwaltung } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface RechnungsverwaltungMaps {
  kundenverwaltungMap: Map<string, Kundenverwaltung>;
}

export function enrichRechnungsverwaltung(
  rechnungsverwaltung: Rechnungsverwaltung[],
  maps: RechnungsverwaltungMaps
): EnrichedRechnungsverwaltung[] {
  return rechnungsverwaltung.map(r => ({
    ...r,
    kundeName: resolveDisplay(r.fields.kunde, maps.kundenverwaltungMap, 'vorname', 'nachname'),
  }));
}
