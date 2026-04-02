// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Kundenverwaltung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kundennummer?: string;
    vorname?: string;
    nachname?: string;
    firma?: string;
    email?: string;
    telefon?: string;
    strasse?: string;
    hausnummer?: string;
    plz?: string;
    ort?: string;
    land?: string;
    notizen?: string;
  };
}

export interface Rechnungsverwaltung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    rechnungsnummer?: string;
    rechnungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    faelligkeitsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    kunde?: string; // applookup -> URL zu 'Kundenverwaltung' Record
    leistungsbeschreibung?: string;
    nettobetrag?: number;
    steuersatz?: LookupValue;
    bruttobetrag?: number;
    zahlungsstatus?: LookupValue;
    zahlungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    rechnung_notizen?: string;
  };
}

export const APP_IDS = {
  KUNDENVERWALTUNG: '69cea3bfc4074258388788d7',
  RECHNUNGSVERWALTUNG: '69cea3c59675d8d532bf48bc',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'rechnungsverwaltung': {
    steuersatz: [{ key: "steuersatz_0", label: "0 %" }, { key: "steuersatz_7", label: "7 %" }, { key: "steuersatz_19", label: "19 %" }],
    zahlungsstatus: [{ key: "offen", label: "Offen" }, { key: "bezahlt", label: "Bezahlt" }, { key: "ueberfaellig", label: "Überfällig" }, { key: "storniert", label: "Storniert" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'kundenverwaltung': {
    'kundennummer': 'string/text',
    'vorname': 'string/text',
    'nachname': 'string/text',
    'firma': 'string/text',
    'email': 'string/email',
    'telefon': 'string/tel',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'plz': 'string/text',
    'ort': 'string/text',
    'land': 'string/text',
    'notizen': 'string/textarea',
  },
  'rechnungsverwaltung': {
    'rechnungsnummer': 'string/text',
    'rechnungsdatum': 'date/date',
    'faelligkeitsdatum': 'date/date',
    'kunde': 'applookup/select',
    'leistungsbeschreibung': 'string/textarea',
    'nettobetrag': 'number',
    'steuersatz': 'lookup/select',
    'bruttobetrag': 'number',
    'zahlungsstatus': 'lookup/radio',
    'zahlungsdatum': 'date/date',
    'rechnung_notizen': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateKundenverwaltung = StripLookup<Kundenverwaltung['fields']>;
export type CreateRechnungsverwaltung = StripLookup<Rechnungsverwaltung['fields']>;