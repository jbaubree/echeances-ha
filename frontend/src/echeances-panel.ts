/**
 * <echeances-panel> — Home Assistant sidebar panel for Échéances.
 *
 * Bloc 2: mounts <echeances-list> which fetches echeances/list and lives on
 * echeances_updated events. The floating "+" button and the edit modal
 * come in Bloc 3.
 */
import { css, html, LitElement } from "lit";
import { customElement, property } from "lit/decorators.js";
import type { HomeAssistant } from "./types";
import "./components/echeances-list";

@customElement("echeances-panel")
export class EcheancesPanel extends LitElement {
  @property({ attribute: false }) hass!: HomeAssistant;
  @property({ attribute: false }) panel!: { config?: unknown };
  @property({ type: Boolean, reflect: true }) narrow = false;

  static styles = css`
    :host {
      display: block;
      padding: 16px;
      color: var(--primary-text-color, #000);
      background: var(--primary-background-color, #fafafa);
      min-height: 100vh;
      box-sizing: border-box;
      font-family: var(--ha-font-family, "Roboto", sans-serif);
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
    @media (max-width: 600px) {
      :host {
        padding: 12px;
      }
      h1 {
        font-size: 20px;
      }
    }
  `;

  render() {
    return html`
      <header>
        <h1>Échéances</h1>
      </header>
      <echeances-list .hass=${this.hass}></echeances-list>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "echeances-panel": EcheancesPanel;
  }
}
