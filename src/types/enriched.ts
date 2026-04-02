import type { Rechnungsverwaltung } from './app';

export type EnrichedRechnungsverwaltung = Rechnungsverwaltung & {
  kundeName: string;
};
