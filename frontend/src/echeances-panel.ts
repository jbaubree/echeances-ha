/**
 * <echeances-panel> — Home Assistant sidebar panel for Échéances.
 *
 * Bloc 3: floating "+" button opens <echeance-dialog> in create mode;
 * clicking an <echeance-row> opens the dialog in edit mode. The
 * echeances_updated event (fired after every mutation) refreshes the list
 * automatically via <echeances-list>.
 */
import { css, html, LitElement } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { Echeance, HomeAssistant } from "./types";
import "./components/echeances-list";
import "./components/echeance-dialog";
import type { DialogMode } from "./components/echeance-dialog";

@customElement("echeances-panel")
export class EcheancesPanel extends LitElement {
  @property({ attribute: false }) hass!: HomeAssistant;
  @property({ attribute: false }) panel!: { config?: unknown };
  @property({ type: Boolean, reflect: true }) narrow = false;

  @state() private _dialogOpen = false;
  @state() private _dialogMode: DialogMode = "create";
  @state() private _dialogEcheance: Echeance | null = null;

  private _openCreate(): void {
    this._dialogMode = "create";
    this._dialogEcheance = null;
    this._dialogOpen = true;
  }

  private _onEditEcheance(e: CustomEvent<Echeance>): void {
    this._dialogMode = "edit";
    this._dialogEcheance = e.detail;
    this._dialogOpen = true;
  }

  private _onDialogClosed(): void {
    this._dialogOpen = false;
    this._dialogEcheance = null;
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
        @edit-echeance=${this._onEditEcheance}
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
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "echeances-panel": EcheancesPanel;
  }
}
