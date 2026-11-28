/**
 * Typed wrapper over hass.callWS / hass.connection for the echeances/* commands.
 *
 * Mutations (create/update/delete/renew/snooze) land in subsequent blocs;
 * Bloc 2 only exposes `list` + `subscribeToUpdates`.
 */
import type { Echeance, HomeAssistant, Recurrence } from "../types";

export const UPDATED_EVENT = "echeances_updated";

export async function listEcheances(hass: HomeAssistant): Promise<Echeance[]> {
  const result = await hass.callWS<{ echeances: Echeance[] }>({
    type: "echeances/list",
  });
  return result.echeances;
}

/**
 * Subscribe to the echeances_updated bus event (fired by services + the WS
 * commands after every mutation). Returns an unsubscribe callable; callers
 * MUST invoke it when the component unmounts.
 */
export async function subscribeToUpdates(
  hass: HomeAssistant,
  onChange: () => void,
): Promise<() => Promise<void>> {
  return hass.connection.subscribeEvents(() => onChange(), UPDATED_EVENT);
}

export interface CreatePayload {
  name: string;
  due_date: string;
  category?: string | null;
  amount?: number | null;
  note?: string | null;
  recurrence?: Recurrence | null;
}

export type UpdatePatch = Partial<CreatePayload>;

export async function createEcheance(
  hass: HomeAssistant,
  payload: CreatePayload,
): Promise<Echeance> {
  const result = await hass.callWS<{ echeance: Echeance }>({
    type: "echeances/create",
    ...payload,
  });
  return result.echeance;
}

export async function updateEcheance(
  hass: HomeAssistant,
  id: string,
  patch: UpdatePatch,
): Promise<Echeance> {
  const result = await hass.callWS<{ echeance: Echeance }>({
    type: "echeances/update",
    echeance_id: id,
    ...patch,
  });
  return result.echeance;
}

export async function renewEcheance(
  hass: HomeAssistant,
  id: string,
): Promise<Echeance> {
  const result = await hass.callWS<{ echeance: Echeance }>({
    type: "echeances/renew",
    echeance_id: id,
  });
  return result.echeance;
}

export async function snoozeEcheance(
  hass: HomeAssistant,
  id: string,
  days = 7,
): Promise<Echeance> {
  const result = await hass.callWS<{ echeance: Echeance }>({
    type: "echeances/snooze",
    echeance_id: id,
    days,
  });
  return result.echeance;
}

export async function deleteEcheance(
  hass: HomeAssistant,
  id: string,
): Promise<void> {
  await hass.callWS<{ success: boolean }>({
    type: "echeances/delete",
    echeance_id: id,
  });
}
