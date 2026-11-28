/**
 * <echeance-row> — single échéance row: status chip + name/category/date + amount.
 *
 * Bloc 2: read-only. Bloc 4 adds a ⋮ menu (edit / renew / snooze / delete).
 */
import { css, html, LitElement } from "lit";
import { customElement, property } from "lit/decorators.js";
import type { Echeance } from "../types";
import {
  daysUntil,
  formatAmount,
  formatDateFR,
} from "../utils/date-helpers";
import "./status-chip";

@customElement("echeance-row")
export class EcheanceRow extends LitElement {
  @property({ attribute: false }) echeance!: Echeance;

  static styles = css`
    :host {
      display: block;
    }
    .row {
      display: grid;
      grid-template-columns: auto 1fr auto;
      gap: 12px;
      align-items: center;
      padding: 12px 16px;
      background: var(--card-background-color, #fff);
      border-radius: var(--ha-card-border-radius, 12px);
      box-shadow: var(--ha-card-box-shadow, none);
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.08));
      cursor: pointer;
      transition: background 0.15s;
    }
    .row:hover {
      background: var(--state-icon-hover-color, var(--divider-color, rgba(0, 0, 0, 0.04)));
    }
    .row:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: 2px;
    }
    .main {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .name {
      font-size: 15px;
      font-weight: 500;
      color: var(--primary-text-color, #000);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .meta {
      font-size: 12px;
      color: var(--secondary-text-color, #727272);
      margin-top: 2px;
    }
    .amount {
      font-variant-numeric: tabular-nums;
      font-weight: 500;
      color: var(--primary-text-color, #000);
      white-space: nowrap;
    }
    .recurrence-dot {
      display: inline-block;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--primary-color, #03a9f4);
      margin-right: 4px;
      vertical-align: middle;
    }
  `;

  private _renderMeta() {
    const e = this.echeance;
    const parts: string[] = [];
    if (e.category) parts.push(e.category);
    parts.push(formatDateFR(e.due_date));
    if (e.recurrence) {
      const u = e.recurrence.unit === "months" ? "mois" : "an(s)";
      parts.push(`tous les ${e.recurrence.value} ${u}`);
    }
    return html`
      ${e.recurrence ? html`<span class="recurrence-dot"></span>` : ""}
      ${parts.join(" · ")}
    `;
  }

  private _onActivate(e: Event): void {
    // Bubbling custom event the parent <echeances-panel> listens for to open
    // the edit dialog. `detail` carries the full échéance so the dialog
    // doesn't need to re-fetch it.
    e.stopPropagation();
    this.dispatchEvent(
      new CustomEvent("edit-echeance", {
        detail: this.echeance,
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _onKeydown(e: KeyboardEvent): void {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this._onActivate(e);
    }
  }

  render() {
    const delta = daysUntil(this.echeance.due_date);
    return html`
      <div
        class="row"
        role="button"
        tabindex="0"
        @click=${this._onActivate}
        @keydown=${this._onKeydown}
      >
        <echeance-status-chip .delta=${delta}></echeance-status-chip>
        <div class="main">
          <div class="name">${this.echeance.name}</div>
          <div class="meta">${this._renderMeta()}</div>
        </div>
        <div class="amount">${formatAmount(this.echeance.amount)}</div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "echeance-row": EcheanceRow;
  }
}
