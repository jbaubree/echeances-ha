/**
 * <echeances-list> — fetches echeances/list on mount, re-fetches on every
 * echeances_updated bus event. Renders an empty state when there are none.
 */
import { css, html, LitElement, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { Echeance, HomeAssistant } from "../types";
import { listEcheances, subscribeToUpdates } from "../utils/ws-client";
import "./echeance-row";

@customElement("echeances-list")
export class EcheancesList extends LitElement {
  @property({ attribute: false }) hass!: HomeAssistant;

  @state() private _echeances: Echeance[] = [];
  @state() private _loading = true;
  @state() private _error: string | null = null;

  private _unsubscribe: (() => Promise<void>) | null = null;

  async connectedCallback(): Promise<void> {
    super.connectedCallback();
    await this._fetch();
    this._unsubscribe = await subscribeToUpdates(this.hass, () => {
      void this._fetch();
    });
  }

  async disconnectedCallback(): Promise<void> {
    super.disconnectedCallback();
    if (this._unsubscribe) {
      try {
        await this._unsubscribe();
      } catch {
        /* non-fatal */
      }
      this._unsubscribe = null;
    }
  }

  protected updated(changed: PropertyValues): void {
    // If hass is reassigned (e.g. HA reconnected), nothing to do — the connection
    // underneath hass.callWS / subscribeEvents is transparent across reconnects.
    super.updated(changed);
  }

  private async _fetch(): Promise<void> {
    try {
      this._echeances = await listEcheances(this.hass);
      this._loading = false;
      this._error = null;
    } catch (err) {
      this._loading = false;
      this._error = String(err);
    }
  }

  static styles = css`
    :host {
      display: block;
    }
    .items {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .empty,
    .loading,
    .error {
      padding: 32px 16px;
      text-align: center;
      border-radius: var(--ha-card-border-radius, 12px);
      background: var(--card-background-color, #fff);
      border: 1px dashed var(--divider-color, rgba(0, 0, 0, 0.12));
    }
    .empty-title {
      font-size: 16px;
      font-weight: 500;
      color: var(--primary-text-color, #000);
      margin-bottom: 4px;
    }
    .empty-sub {
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
    }
    .error {
      color: var(--error-color, #db4437);
      border-color: var(--error-color, #db4437);
    }
  `;

  render() {
    if (this._loading) {
      return html`<div class="loading">Chargement…</div>`;
    }
    if (this._error) {
      return html`<div class="error">Erreur : ${this._error}</div>`;
    }
    if (this._echeances.length === 0) {
      return html`
        <div class="empty">
          <div class="empty-title">Aucune échéance pour l'instant</div>
          <div class="empty-sub">
            Ajoute une échéance via le bouton + (bientôt) ou le service
            <code>echeances.add</code> dans les outils de développement.
          </div>
        </div>
      `;
    }
    return html`
      <div class="items">
        ${this._echeances.map(
          (e) => html`<echeance-row .echeance=${e}></echeance-row>`,
        )}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "echeances-list": EcheancesList;
  }
}
