/**
 * <echeances-list> — fetches echeances/list on mount, re-fetches on every
 * echeances_updated bus event. Adds a search / sort / hide-far-futures bar
 * above the list once there's at least one échéance.
 */
import { css, html, LitElement } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { Echeance, HomeAssistant } from "../types";
import { daysUntil } from "../utils/date-helpers";
import { listEcheances, subscribeToUpdates } from "../utils/ws-client";
import "./echeance-row";

type SortMode = "due_asc" | "due_desc" | "name" | "amount_desc";

@customElement("echeances-list")
export class EcheancesList extends LitElement {
  @property({ attribute: false }) hass!: HomeAssistant;

  @state() private _echeances: Echeance[] = [];
  @state() private _loading = true;
  @state() private _error: string | null = null;

  // Header controls
  @state() private _search = "";
  @state() private _sort: SortMode = "due_asc";
  @state() private _hideFarFutures = false;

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

  private _applyFilters(items: Echeance[]): Echeance[] {
    let filtered = items;
    const q = this._search.trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          (e.category?.toLowerCase().includes(q) ?? false),
      );
    }
    if (this._hideFarFutures) {
      filtered = filtered.filter((e) => daysUntil(e.due_date) <= 30);
    }
    return filtered;
  }

  private _sortItems(items: Echeance[]): Echeance[] {
    // Copy so the state array stays untouched.
    const copy = [...items];
    switch (this._sort) {
      case "due_desc":
        copy.sort((a, b) => b.due_date.localeCompare(a.due_date));
        break;
      case "name":
        copy.sort((a, b) => a.name.localeCompare(b.name, "fr"));
        break;
      case "amount_desc":
        copy.sort((a, b) => (b.amount ?? 0) - (a.amount ?? 0));
        break;
      case "due_asc":
      default:
        copy.sort((a, b) => a.due_date.localeCompare(b.due_date));
    }
    return copy;
  }

  static styles = css`
    :host {
      display: block;
    }
    .controls {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 10px;
      margin-bottom: 16px;
      align-items: center;
    }
    .controls input[type="search"],
    .controls select {
      font: inherit;
      padding: 8px 10px;
      border-radius: 6px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #000);
      box-sizing: border-box;
    }
    .controls input[type="search"]:focus,
    .controls select:focus {
      outline: none;
      border-color: var(--primary-color, #03a9f4);
      box-shadow: 0 0 0 2px rgba(var(--rgb-primary-color, 3, 169, 244), 0.15);
    }
    .filter-toggle {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
      cursor: pointer;
      grid-column: 1 / -1;
      user-select: none;
    }
    .filter-toggle input[type="checkbox"] {
      margin: 0;
      accent-color: var(--primary-color, #03a9f4);
    }
    .meta-count {
      font-size: 12px;
      color: var(--secondary-text-color, #727272);
      margin-bottom: 8px;
    }
    .items {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .empty,
    .loading,
    .error,
    .no-results {
      padding: 32px 16px;
      text-align: center;
      border-radius: var(--ha-card-border-radius, 12px);
      background: var(--card-background-color, #fff);
      border: 1px dashed var(--divider-color, rgba(0, 0, 0, 0.12));
    }
    .empty-title,
    .no-results-title {
      font-size: 16px;
      font-weight: 500;
      color: var(--primary-text-color, #000);
      margin-bottom: 4px;
    }
    .empty-sub,
    .no-results-sub {
      font-size: 13px;
      color: var(--secondary-text-color, #727272);
    }
    .error {
      color: var(--error-color, #db4437);
      border-color: var(--error-color, #db4437);
    }
  `;

  private _renderControls() {
    return html`
      <div class="controls">
        <input
          type="search"
          placeholder="Rechercher par nom ou catégorie…"
          .value=${this._search}
          @input=${(e: Event) =>
            (this._search = (e.target as HTMLInputElement).value)}
          aria-label="Rechercher une échéance"
        />
        <select
          .value=${this._sort}
          @change=${(e: Event) => {
            this._sort = (e.target as HTMLSelectElement).value as SortMode;
          }}
          aria-label="Trier par"
        >
          <option value="due_asc">Date ↑ (proche en 1er)</option>
          <option value="due_desc">Date ↓</option>
          <option value="name">Nom (A-Z)</option>
          <option value="amount_desc">Montant ↓</option>
        </select>
        <label class="filter-toggle">
          <input
            type="checkbox"
            .checked=${this._hideFarFutures}
            @change=${(e: Event) =>
              (this._hideFarFutures = (e.target as HTMLInputElement).checked)}
          />
          Masquer les échéances à plus de 30 jours
        </label>
      </div>
    `;
  }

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
            Ajoute ta première échéance avec le bouton + en bas à droite.
          </div>
        </div>
      `;
    }

    const visible = this._sortItems(this._applyFilters(this._echeances));
    const total = this._echeances.length;
    const filtered = visible.length;
    const hasFilter =
      this._search.trim() !== "" || this._hideFarFutures;

    return html`
      ${this._renderControls()}
      ${hasFilter
        ? html`<div class="meta-count">
            ${filtered} sur ${total} échéance${total > 1 ? "s" : ""}
          </div>`
        : ""}
      ${visible.length === 0
        ? html`
            <div class="no-results">
              <div class="no-results-title">Aucun résultat</div>
              <div class="no-results-sub">
                Essaie une autre recherche ou décoche le filtre.
              </div>
            </div>
          `
        : html`
            <div class="items">
              ${visible.map(
                (e) => html`<echeance-row .echeance=${e}></echeance-row>`,
              )}
            </div>
          `}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "echeances-list": EcheancesList;
  }
}
