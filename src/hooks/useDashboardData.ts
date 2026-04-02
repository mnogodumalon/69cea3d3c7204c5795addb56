import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Kundenverwaltung, Rechnungsverwaltung } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [kundenverwaltung, setKundenverwaltung] = useState<Kundenverwaltung[]>([]);
  const [rechnungsverwaltung, setRechnungsverwaltung] = useState<Rechnungsverwaltung[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [kundenverwaltungData, rechnungsverwaltungData] = await Promise.all([
        LivingAppsService.getKundenverwaltung(),
        LivingAppsService.getRechnungsverwaltung(),
      ]);
      setKundenverwaltung(kundenverwaltungData);
      setRechnungsverwaltung(rechnungsverwaltungData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [kundenverwaltungData, rechnungsverwaltungData] = await Promise.all([
          LivingAppsService.getKundenverwaltung(),
          LivingAppsService.getRechnungsverwaltung(),
        ]);
        setKundenverwaltung(kundenverwaltungData);
        setRechnungsverwaltung(rechnungsverwaltungData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  const kundenverwaltungMap = useMemo(() => {
    const m = new Map<string, Kundenverwaltung>();
    kundenverwaltung.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kundenverwaltung]);

  return { kundenverwaltung, setKundenverwaltung, rechnungsverwaltung, setRechnungsverwaltung, loading, error, fetchAll, kundenverwaltungMap };
}