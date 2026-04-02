import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichRechnungsverwaltung } from '@/lib/enrich';
import type { EnrichedRechnungsverwaltung } from '@/types/enriched';
import type { Kundenverwaltung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { formatDate, formatCurrency } from '@/lib/formatters';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { RechnungsverwaltungDialog } from '@/components/dialogs/RechnungsverwaltungDialog';
import { KundenverwaltungDialog } from '@/components/dialogs/KundenverwaltungDialog';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck,
  IconPlus, IconPencil, IconTrash, IconReceipt, IconUsers,
  IconClock, IconCircleCheck, IconAlertTriangle, IconBan,
  IconMail, IconPhone, IconBuilding,
} from '@tabler/icons-react';

const APPGROUP_ID = '69cea3d3c7204c5795addb56';
const REPAIR_ENDPOINT = '/claude/build/repair';

type ZahlungsStatus = 'offen' | 'bezahlt' | 'ueberfaellig' | 'storniert';

const STATUS_CONFIG: Record<ZahlungsStatus, {
  label: string;
  icon: React.ReactNode;
  bg: string;
  badge: string;
  border: string;
}> = {
  offen: {
    label: 'Offen',
    icon: <IconClock size={15} className="shrink-0" />,
    bg: 'bg-blue-50',
    badge: 'bg-blue-100 text-blue-700',
    border: 'border-blue-200',
  },
  ueberfaellig: {
    label: 'Überfällig',
    icon: <IconAlertTriangle size={15} className="shrink-0" />,
    bg: 'bg-red-50',
    badge: 'bg-red-100 text-red-700',
    border: 'border-red-300',
  },
  bezahlt: {
    label: 'Bezahlt',
    icon: <IconCircleCheck size={15} className="shrink-0" />,
    bg: 'bg-green-50',
    badge: 'bg-green-100 text-green-700',
    border: 'border-green-200',
  },
  storniert: {
    label: 'Storniert',
    icon: <IconBan size={15} className="shrink-0" />,
    bg: 'bg-gray-50',
    badge: 'bg-gray-100 text-gray-500',
    border: 'border-gray-200',
  },
};

const STATUS_ORDER: ZahlungsStatus[] = ['offen', 'ueberfaellig', 'bezahlt', 'storniert'];

export default function DashboardOverview() {
  const {
    kundenverwaltung, rechnungsverwaltung,
    kundenverwaltungMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedRechnungsverwaltung = enrichRechnungsverwaltung(rechnungsverwaltung, { kundenverwaltungMap });

  // --- State ---
  const [activeTab, setActiveTab] = useState<'rechnungen' | 'kunden'>('rechnungen');
  const [selectedKundeId, setSelectedKundeId] = useState<string | null>(null);

  // Rechnung dialog state
  const [rechnungDialogOpen, setRechnungDialogOpen] = useState(false);
  const [editRechnung, setEditRechnung] = useState<EnrichedRechnungsverwaltung | null>(null);
  const [deleteRechnung, setDeleteRechnung] = useState<EnrichedRechnungsverwaltung | null>(null);

  // Kunde dialog state
  const [kundeDialogOpen, setKundeDialogOpen] = useState(false);
  const [editKunde, setEditKunde] = useState<Kundenverwaltung | null>(null);
  const [deleteKunde, setDeleteKunde] = useState<Kundenverwaltung | null>(null);

  // --- KPIs ---
  const totalRechnungen = rechnungsverwaltung.length;
  const offenRechnungen = rechnungsverwaltung.filter(r => r.fields.zahlungsstatus?.key === 'offen' || r.fields.zahlungsstatus?.key === 'ueberfaellig');
  const offenBetrag = offenRechnungen.reduce((s, r) => s + (r.fields.bruttobetrag ?? 0), 0);
  const bezahltBetrag = rechnungsverwaltung
    .filter(r => r.fields.zahlungsstatus?.key === 'bezahlt')
    .reduce((s, r) => s + (r.fields.bruttobetrag ?? 0), 0);
  const ueberfaellig = rechnungsverwaltung.filter(r => r.fields.zahlungsstatus?.key === 'ueberfaellig').length;

  // --- Grouped by status ---
  const grouped = useMemo(() => {
    const map: Record<ZahlungsStatus, EnrichedRechnungsverwaltung[]> = {
      offen: [], ueberfaellig: [], bezahlt: [], storniert: [],
    };
    const filtered = selectedKundeId
      ? enrichedRechnungsverwaltung.filter(r => {
          const url = r.fields.kunde;
          return url && url.endsWith(selectedKundeId);
        })
      : enrichedRechnungsverwaltung;
    filtered.forEach(r => {
      const key = (r.fields.zahlungsstatus?.key ?? 'offen') as ZahlungsStatus;
      if (map[key]) map[key].push(r);
      else map['offen'].push(r);
    });
    return map;
  }, [enrichedRechnungsverwaltung, selectedKundeId]);

  // --- Handlers ---
  const handleOpenCreateRechnung = (kundeId?: string) => {
    setEditRechnung(null);
    setRechnungDialogOpen(true);
    if (kundeId) setSelectedKundeId(kundeId);
  };

  const handleEditRechnung = (r: EnrichedRechnungsverwaltung) => {
    setEditRechnung(r);
    setRechnungDialogOpen(true);
  };

  const handleDeleteRechnungConfirm = async () => {
    if (!deleteRechnung) return;
    await LivingAppsService.deleteRechnungsverwaltungEntry(deleteRechnung.record_id);
    setDeleteRechnung(null);
    fetchAll();
  };

  const handleOpenCreateKunde = () => {
    setEditKunde(null);
    setKundeDialogOpen(true);
  };

  const handleEditKunde = (k: Kundenverwaltung) => {
    setEditKunde(k);
    setKundeDialogOpen(true);
  };

  const handleDeleteKundeConfirm = async () => {
    if (!deleteKunde) return;
    await LivingAppsService.deleteKundenverwaltungEntry(deleteKunde.record_id);
    setDeleteKunde(null);
    fetchAll();
  };

  // Rechnung defaultValues with full URL for applookup
  const rechnungDefaultValues = useMemo(() => {
    if (editRechnung) return editRechnung.fields;
    if (selectedKundeId) {
      return { kunde: createRecordUrl(APP_IDS.KUNDENVERWALTUNG, selectedKundeId) };
    }
    return undefined;
  }, [editRechnung, selectedKundeId]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Rechnungen gesamt"
          value={String(totalRechnungen)}
          description="Alle Rechnungen"
          icon={<IconReceipt size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Offen / Fällig"
          value={formatCurrency(offenBetrag)}
          description={`${offenRechnungen.length} Rechnung${offenRechnungen.length !== 1 ? 'en' : ''}`}
          icon={<IconClock size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Eingenommen"
          value={formatCurrency(bezahltBetrag)}
          description="Bezahlte Rechnungen"
          icon={<IconCircleCheck size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Überfällig"
          value={String(ueberfaellig)}
          description="Sofortiger Handlungsbedarf"
          icon={<IconAlertTriangle size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Tab Switch */}
      <div className="flex items-center gap-2 border-b border-border pb-0">
        <button
          onClick={() => setActiveTab('rechnungen')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'rechnungen'
              ? 'border-primary text-foreground'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <span className="flex items-center gap-1.5">
            <IconReceipt size={15} className="shrink-0" />
            Rechnungen
          </span>
        </button>
        <button
          onClick={() => setActiveTab('kunden')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'kunden'
              ? 'border-primary text-foreground'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <span className="flex items-center gap-1.5">
            <IconUsers size={15} className="shrink-0" />
            Kunden
            {selectedKundeId && (
              <span className="ml-1 px-1.5 py-0.5 text-xs bg-primary/10 text-primary rounded-full">Filter aktiv</span>
            )}
          </span>
        </button>
      </div>

      {/* Rechnungen Tab — Kanban by Status */}
      {activeTab === 'rechnungen' && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-lg font-semibold truncate">
                {selectedKundeId
                  ? `Rechnungen von ${kundenverwaltungMap.get(selectedKundeId)?.fields.vorname ?? ''} ${kundenverwaltungMap.get(selectedKundeId)?.fields.nachname ?? ''}`
                  : 'Alle Rechnungen'}
              </h2>
              {selectedKundeId && (
                <button
                  onClick={() => setSelectedKundeId(null)}
                  className="text-xs text-muted-foreground hover:text-foreground underline shrink-0"
                >
                  Filter entfernen
                </button>
              )}
            </div>
            <Button size="sm" onClick={() => handleOpenCreateRechnung()}>
              <IconPlus size={15} className="shrink-0 mr-1" />
              Neue Rechnung
            </Button>
          </div>

          {/* Kanban Board */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {STATUS_ORDER.map(status => {
              const cfg = STATUS_CONFIG[status];
              const items = grouped[status];
              return (
                <div key={status} className={`rounded-2xl border ${cfg.border} ${cfg.bg} p-3 flex flex-col gap-2 min-h-[200px]`}>
                  {/* Column Header */}
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${cfg.badge}`}>
                      {cfg.icon}
                      {cfg.label}
                    </span>
                    <span className="ml-auto text-xs text-muted-foreground font-medium">{items.length}</span>
                  </div>

                  {/* Cards */}
                  {items.length === 0 && (
                    <div className="flex-1 flex items-center justify-center">
                      <p className="text-xs text-muted-foreground text-center py-4">Keine Rechnungen</p>
                    </div>
                  )}
                  {items.map(rechnung => (
                    <div
                      key={rechnung.record_id}
                      className="bg-white rounded-xl border border-white/80 shadow-sm p-3 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-1 min-w-0">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate text-foreground">
                            {rechnung.fields.rechnungsnummer ?? '—'}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {rechnung.kundeName || 'Kein Kunde'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => handleEditRechnung(rechnung)}
                            className="p-1 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                            title="Bearbeiten"
                          >
                            <IconPencil size={13} className="shrink-0" />
                          </button>
                          <button
                            onClick={() => setDeleteRechnung(rechnung)}
                            className="p-1 rounded-lg hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                            title="Löschen"
                          >
                            <IconTrash size={13} className="shrink-0" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-1 text-xs">
                        <span className="font-semibold text-foreground">
                          {rechnung.fields.bruttobetrag != null ? formatCurrency(rechnung.fields.bruttobetrag) : '—'}
                        </span>
                        <span className="text-muted-foreground">
                          {rechnung.fields.faelligkeitsdatum
                            ? `Fällig: ${formatDate(rechnung.fields.faelligkeitsdatum)}`
                            : formatDate(rechnung.fields.rechnungsdatum)}
                        </span>
                      </div>
                      {rechnung.fields.leistungsbeschreibung && (
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {rechnung.fields.leistungsbeschreibung}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Kunden Tab */}
      {activeTab === 'kunden' && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-lg font-semibold">Kundenliste ({kundenverwaltung.length})</h2>
            <Button size="sm" onClick={handleOpenCreateKunde}>
              <IconPlus size={15} className="shrink-0 mr-1" />
              Neuer Kunde
            </Button>
          </div>

          {kundenverwaltung.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
              <IconUsers size={48} className="text-muted-foreground" stroke={1.5} />
              <p className="text-muted-foreground text-sm">Noch keine Kunden angelegt.</p>
              <Button size="sm" onClick={handleOpenCreateKunde}>
                <IconPlus size={15} className="mr-1" />Ersten Kunden anlegen
              </Button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {kundenverwaltung.map(kunde => {
              const rechnungenCount = rechnungsverwaltung.filter(r => r.fields.kunde?.endsWith(kunde.record_id)).length;
              const isSelected = selectedKundeId === kunde.record_id;
              return (
                <div
                  key={kunde.record_id}
                  className={`rounded-2xl border bg-card p-4 space-y-3 transition-all ${
                    isSelected ? 'border-primary ring-2 ring-primary/20' : 'border-border hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">
                        {[kunde.fields.vorname, kunde.fields.nachname].filter(Boolean).join(' ') || '—'}
                      </p>
                      {kunde.fields.firma && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                          <IconBuilding size={11} className="shrink-0" />
                          <span className="truncate">{kunde.fields.firma}</span>
                        </p>
                      )}
                      {kunde.fields.kundennummer && (
                        <p className="text-xs text-muted-foreground">Nr. {kunde.fields.kundennummer}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleEditKunde(kunde)}
                        className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                        title="Bearbeiten"
                      >
                        <IconPencil size={14} className="shrink-0" />
                      </button>
                      <button
                        onClick={() => setDeleteKunde(kunde)}
                        className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                        title="Löschen"
                      >
                        <IconTrash size={14} className="shrink-0" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    {kunde.fields.email && (
                      <a
                        href={`mailto:${kunde.fields.email}`}
                        className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1.5 min-w-0"
                        onClick={e => e.stopPropagation()}
                      >
                        <IconMail size={12} className="shrink-0" />
                        <span className="truncate">{kunde.fields.email}</span>
                      </a>
                    )}
                    {kunde.fields.telefon && (
                      <a
                        href={`tel:${kunde.fields.telefon}`}
                        className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1.5 min-w-0"
                        onClick={e => e.stopPropagation()}
                      >
                        <IconPhone size={12} className="shrink-0" />
                        <span className="truncate">{kunde.fields.telefon}</span>
                      </a>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-border gap-2 flex-wrap">
                    <button
                      onClick={() => {
                        setSelectedKundeId(isSelected ? null : kunde.record_id);
                        setActiveTab('rechnungen');
                      }}
                      className="text-xs text-primary hover:underline"
                    >
                      {rechnungenCount} Rechnung{rechnungenCount !== 1 ? 'en' : ''}
                    </button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-6 text-xs px-2"
                      onClick={() => {
                        setSelectedKundeId(kunde.record_id);
                        handleOpenCreateRechnung(kunde.record_id);
                        setActiveTab('rechnungen');
                      }}
                    >
                      <IconPlus size={11} className="shrink-0 mr-0.5" />
                      Rechnung
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Rechnung Dialog */}
      <RechnungsverwaltungDialog
        open={rechnungDialogOpen}
        onClose={() => { setRechnungDialogOpen(false); setEditRechnung(null); }}
        onSubmit={async (fields) => {
          if (editRechnung) {
            await LivingAppsService.updateRechnungsverwaltungEntry(editRechnung.record_id, fields);
          } else {
            await LivingAppsService.createRechnungsverwaltungEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={rechnungDefaultValues}
        kundenverwaltungList={kundenverwaltung}
        enablePhotoScan={AI_PHOTO_SCAN['Rechnungsverwaltung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Rechnungsverwaltung']}
      />

      {/* Kunde Dialog */}
      <KundenverwaltungDialog
        open={kundeDialogOpen}
        onClose={() => { setKundeDialogOpen(false); setEditKunde(null); }}
        onSubmit={async (fields) => {
          if (editKunde) {
            await LivingAppsService.updateKundenverwaltungEntry(editKunde.record_id, fields);
          } else {
            await LivingAppsService.createKundenverwaltungEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editKunde?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Kundenverwaltung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Kundenverwaltung']}
      />

      {/* Delete Rechnung Confirm */}
      <ConfirmDialog
        open={!!deleteRechnung}
        title="Rechnung löschen"
        description={`Rechnung "${deleteRechnung?.fields.rechnungsnummer ?? ''}" wirklich löschen?`}
        onConfirm={handleDeleteRechnungConfirm}
        onClose={() => setDeleteRechnung(null)}
      />

      {/* Delete Kunde Confirm */}
      <ConfirmDialog
        open={!!deleteKunde}
        title="Kunden löschen"
        description={`Kunde "${[deleteKunde?.fields.vorname, deleteKunde?.fields.nachname].filter(Boolean).join(' ')}" wirklich löschen?`}
        onConfirm={handleDeleteKundeConfirm}
        onClose={() => setDeleteKunde(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-10 w-64" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-64 rounded-2xl" />)}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte laden Sie die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte kontaktieren Sie den Support.</p>}
    </div>
  );
}
