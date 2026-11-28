/** Shared types for the Échéances panel. */

export interface Recurrence {
  value: number;
  unit: "months" | "years";
}

export interface Echeance {
  id: string;
  name: string;
  category: string | null;
  due_date: string; // ISO "YYYY-MM-DD"
  amount: number | null;
  note: string | null;
  recurrence: Recurrence | null;
  created_at: string; // ISO datetime
  updated_at: string; // ISO datetime
}

/** Subset of the HA frontend's `HomeAssistant` interface we actually touch. */
export interface HomeAssistant {
  connection: {
    sendMessagePromise: <T = unknown>(
      msg: Record<string, unknown>,
    ) => Promise<T>;
    subscribeEvents: <T = unknown>(
      callback: (ev: { event_type: string; data: T }) => void,
      eventType: string,
    ) => Promise<() => Promise<void>>;
  };
  callWS: <T = unknown>(msg: Record<string, unknown>) => Promise<T>;
  language?: string;
  themes?: { darkMode: boolean };
}
