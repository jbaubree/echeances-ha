/**
 * <echeance-row> — single échéance row: status chip + name/category/date +
 * amount + ⋮ action menu.
 *
 * Clicking the row body emits `edit-echeance`. The ⋮ popover emits one of:
 * `edit-echeance`, `renew-echeance`, `snooze-echeance`, `delete-echeance`.
 * All events carry the full Echeance in detail.
 */
import { css, html, LitElement } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { Echeance } from "../types";
import {
  daysUntil,
  formatAmount,
  formatDateFR,
} from "../utils/date-helpers";
import "./status-chip";

type RowEventType =
  | "edit-echeance"
  | "renew-echeance"
  | "snooze-echeance"
  | "delete-echeance";

@customElement("echeance-row")
export class EcheanceRow extends LitElement {
  @property({ attribute: false }) echeance!: Echeance;

  @state() private _menuOpen = false;

  connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener("click", this._onDocumentClick);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener("click", this._onDocumentClick);
  }

  /** Any click outside the row's shadow boundary closes the menu. */
  private _onDocumentClick = (e: MouseEvent): void => {
    if (!this._menuOpen) return;
    const path = e.composedPath();
    if (!path.includes(this)) this._menuOpen = false;
  };

  private _emit(type: RowEventType): void {
    this.dispatchEvent(
      new CustomEvent(type, {
        detail: this.echeance,
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _onRowActivate(e: Event): void {
    // Row body click = edit. ⋮ button + menu items stopPropagation themselves.
    e.stopPropagation();
    this._emit("edit-echeance");
  }

  private _onRowKeydown(e: KeyboardEvent): void {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this._onRowActivate(e);
    }
  }

  private _onMenuButtonClick(e: Event): void {
    e.stopPropagation();
    this._menuOpen = !this._menuOpen;
  }

  private _onMenuAction(type: RowEventType, e: Event): void {
    e.stopPropagation();
    this._menuOpen = false;
    this._emit(type);
  }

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

  static styles = css`
    :host {
      display: block;
      position: relative;
    }
    .row {
      display: grid;
      grid-template-columns: auto 1fr auto auto;
      gap: 12px;
      align-items: center;
      padding: 12px 8px 12px 16px;
      background: var(--card-background-color, #fff);
      border-radius: var(--ha-card-border-radius, 12px);
      box-shadow: var(--ha-card-box-shadow, none);
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.08));
      cursor: pointer;
      transition: background 0.15s;
    }
    .row:hover {
      background: var(
        --state-icon-hover-color,
        var(--divider-color, rgba(0, 0, 0, 0.04))
      );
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

    .menu-wrapper {
      position: relative;
    }
    .menu-button {
      width: 32px;
      height: 32px;
      border: none;
      background: transparent;
      cursor: pointer;
      border-radius: 50%;
      color: var(--secondary-text-color, #727272);
      font-size: 20px;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .menu-button:hover {
      background: var(--divider-color, rgba(0, 0, 0, 0.08));
      color: var(--primary-text-color, #000);
    }
    .menu-button:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: 1px;
    }

    .menu {
      position: absolute;
      top: calc(100% + 4px);
      right: 0;
      min-width: 180px;
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: 8px;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.2);
      padding: 4px 0;
      z-index: 50;
    }
    .menu button {
      display: block;
      width: 100%;
      text-align: left;
      padding: 8px 14px;
      border: none;
      background: transparent;
      cursor: pointer;
      font: inherit;
      color: var(--primary-text-color, #000);
    }
    .menu button:hover {
      background: var(--divider-color, rgba(0, 0, 0, 0.06));
    }
    .menu button.danger {
      color: var(--error-color, #db4437);
    }
    .menu button:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
  `;

  render() {
    const delta = daysUntil(this.echeance.due_date);
    const isRecurrent = !!this.echeance.recurrence;
    return html`
      <div
        class="row"
        role="button"
        tabindex="0"
        @click=${this._onRowActivate}
        @keydown=${this._onRowKeydown}
      >
        <echeance-status-chip .delta=${delta}></echeance-status-chip>
        <div class="main">
          <div class="name">${this.echeance.name}</div>
          <div class="meta">${this._renderMeta()}</div>
        </div>
        <div class="amount">${formatAmount(this.echeance.amount)}</div>
        <div class="menu-wrapper">
          <button
            class="menu-button"
            type="button"
            aria-label="Actions"
            aria-haspopup="menu"
            aria-expanded=${this._menuOpen}
            @click=${this._onMenuButtonClick}
          >
            ⋮
          </button>
          ${this._menuOpen
            ? html`
                <div class="menu" role="menu">
                  <button
                    role="menuitem"
                    type="button"
                    @click=${(e: Event) =>
                      this._onMenuAction("edit-echeance", e)}
                  >
                    Modifier
                  </button>
                  <button
                    role="menuitem"
                    type="button"
                    ?disabled=${!isRecurrent}
                    title=${!isRecurrent
                      ? "Échéance non récurrente"
                      : ""}
                    @click=${(e: Event) =>
                      isRecurrent && this._onMenuAction("renew-echeance", e)}
                  >
                    Renouveler
                  </button>
                  <button
                    role="menuitem"
                    type="button"
                    @click=${(e: Event) =>
                      this._onMenuAction("snooze-echeance", e)}
                  >
                    Reporter 7j
                  </button>
                  <button
                    class="danger"
                    role="menuitem"
                    type="button"
                    @click=${(e: Event) =>
                      this._onMenuAction("delete-echeance", e)}
                  >
                    Supprimer
                  </button>
                </div>
              `
            : ""}
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "echeance-row": EcheanceRow;
  }
}
