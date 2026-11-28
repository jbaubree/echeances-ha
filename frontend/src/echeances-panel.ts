/**
 * <echeances-panel> — Home Assistant sidebar panel for Échéances.
 *
 * Bloc 4: row ⋮ menu wires renew / snooze / delete via the WS API. Delete
 * goes through a confirm-dialog first; renew and snooze fire directly
 * (list refreshes via the echeances_updated event). Any failure is surfaced
 * as a toast-style banner.
 */
import { css, html, LitElement } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { Echeance, HomeAssistant } from "./types";
import {
  deleteEcheance,
  listEcheances,
  renewEcheance,
  snoozeEcheance,
} from "./utils/ws-client";
import "./components/echeances-list";
import "./components/echeance-dialog";
import "./components/confirm-dialog";
import type { DialogMode } from "./components/echeance-dialog";

@customElement("echeances-panel")
export class EcheancesPanel extends LitElement {
  @property({ attribute: false }) hass!: HomeAssistant;
  @property({ attribute: false }) panel!: { config?: unknown };
  @property({ type: Boolean, reflect: true }) narrow = false;

  // Edit dialog state
  @state() private _dialogOpen = false;
  @state() private _dialogMode: DialogMode = "create";
  @state() private _dialogEcheance: Echeance | null = null;

  // Confirm-delete dialog state
  @state() private _confirmOpen = false;
  @state() private _pendingDelete: Echeance | null = null;

  // Toast-style banner for action errors
  @state() private _toast: { message: string; kind: "error" } | null = null;

  firstUpdated(): void {
    // Deep link: if the panel is opened with ?id=<uuid> (from an actionable
    // notification's "Ouvrir" button), auto-open the edit dialog for that
    // échéance. Clean the URL afterwards so a refresh doesn't re-open it.
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    if (id) {
      void this._openFromDeepLink(id);
    }
  }

  private async _openFromDeepLink(id: string): Promise<void> {
    try {
      const items = await listEcheances(this.hass);
      const found = items.find((e) => e.id === id);
      if (found) {
        this._dialogMode = "edit";
        this._dialogEcheance = found;
        this._dialogOpen = true;
      } else {
        this._showError(`Échéance introuvable : ${id}`);
      }
    } catch (err) {
      this._showError(`Impossible d'ouvrir l'échéance : ${err}`);
    } finally {
      // Strip ?id from the URL without triggering navigation.
      const clean = window.location.pathname;
      window.history.replaceState(null, "", clean);
    }
  }

  private _openCreate(): void {
    this._dialogMode = "create";
    this._dialogEcheance = null;
    this._dialogOpen = true;
  }

  private _onEdit(e: CustomEvent<Echeance>): void {
    this._dialogMode = "edit";
    this._dialogEcheance = e.detail;
    this._dialogOpen = true;
  }

  private _onDialogClosed(): void {
    this._dialogOpen = false;
    this._dialogEcheance = null;
  }

  private async _onRenew(e: CustomEvent<Echeance>): Promise<void> {
    try {
      await renewEcheance(this.hass, e.detail.id);
    } catch (err) {
      this._showError(`Impossible de renouveler : ${err}`);
    }
  }

  private async _onSnooze(e: CustomEvent<Echeance>): Promise<void> {
    try {
      await snoozeEcheance(this.hass, e.detail.id, 7);
    } catch (err) {
      this._showError(`Impossible de reporter : ${err}`);
    }
  }

  private _onDeleteRequest(e: CustomEvent<Echeance>): void {
    this._pendingDelete = e.detail;
    this._confirmOpen = true;
  }

  private async _onDeleteConfirmed(): Promise<void> {
    const target = this._pendingDelete;
    this._confirmOpen = false;
    this._pendingDelete = null;
    if (!target) return;
    try {
      await deleteEcheance(this.hass, target.id);
    } catch (err) {
      this._showError(`Impossible de supprimer : ${err}`);
    }
  }

  private _onDeleteCancelled(): void {
    this._confirmOpen = false;
    this._pendingDelete = null;
  }

  private _showError(message: string): void {
    this._toast = { message, kind: "error" };
    // Auto-dismiss after a few seconds
    window.setTimeout(() => {
      this._toast = null;
    }, 5000);
  }

  static styles = css`
    :host {
      display: block;
      padding: 16px;
      padding-bottom: 96px;
      color: var(--primary-text-color, #000);
      background: var(--primary-background-color, #fafafa);
      min-height: 100vh;
      box-sizing: border-box;
      font-family: var(--ha-font-family, "Roboto", sans-serif);
      position: relative;
    }
    header {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 24px;
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      padding-bottom: 16px;
    }
    h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 500;
    }
    .fab {
      position: fixed;
      right: 24px;
      bottom: 24px;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      border: none;
      background: var(--primary-color, #03a9f4);
      color: var(--text-primary-color, #fff);
      font-size: 32px;
      font-weight: 300;
      line-height: 1;
      cursor: pointer;
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.25);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10;
      transition: transform 0.15s, filter 0.15s;
    }
    .fab:hover {
      filter: brightness(1.05);
      transform: translateY(-1px);
    }
    .fab:active {
      transform: translateY(0);
    }
    .fab:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: 3px;
    }
    .toast {
      position: fixed;
      left: 50%;
      bottom: 24px;
      transform: translateX(-50%);
      max-width: calc(100vw - 32px);
      padding: 12px 20px;
      border-radius: 8px;
      font-size: 14px;
      z-index: 20;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
    }
    .toast.error {
      background: var(--error-color, #db4437);
      color: var(--text-primary-color, #fff);
    }
    @media (max-width: 600px) {
      :host {
        padding: 12px;
        padding-bottom: 96px;
      }
      h1 {
        font-size: 20px;
      }
      .fab {
        right: 16px;
        bottom: 16px;
      }
    }
  `;

  render() {
    return html`
      <header>
        <h1>Échéances</h1>
      </header>

      <echeances-list
        .hass=${this.hass}
        @edit-echeance=${this._onEdit}
        @renew-echeance=${this._onRenew}
        @snooze-echeance=${this._onSnooze}
        @delete-echeance=${this._onDeleteRequest}
      ></echeances-list>

      <button
        class="fab"
        type="button"
        aria-label="Ajouter une échéance"
        @click=${this._openCreate}
      >
        +
      </button>

      <echeance-dialog
        .hass=${this.hass}
        .open=${this._dialogOpen}
        .mode=${this._dialogMode}
        .echeance=${this._dialogEcheance}
        @dialog-closed=${this._onDialogClosed}
      ></echeance-dialog>

      <confirm-dialog
        .open=${this._confirmOpen}
        title="Supprimer cette échéance ?"
        message=${this._pendingDelete
          ? `« ${this._pendingDelete.name} » sera supprimée définitivement.`
          : ""}
        confirmLabel="Supprimer"
        cancelLabel="Annuler"
        variant="danger"
        @confirm=${this._onDeleteConfirmed}
        @cancel=${this._onDeleteCancelled}
      ></confirm-dialog>

      ${this._toast
        ? html`<div class="toast ${this._toast.kind}">${this._toast.message}</div>`
        : ""}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "echeances-panel": EcheancesPanel;
  }
}
