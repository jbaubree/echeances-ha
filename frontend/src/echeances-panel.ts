/**
 * <echeances-panel> — Home Assistant sidebar panel for Échéances.
 *
 * Bloc 1 (bootstrap): minimal shell that proves the panel loads, picks up HA
 * theme variables, and has access to the hass connection. Subsequent blocs
 * add list / dialog / actions.
 */
import { css, html, LitElement, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";

/** Minimal HA type surface we touch from the panel. */
interface HomeAssistant {
  connection: {
    sendMessagePromise: <T = unknown>(msg: Record<string, unknown>) => Promise<T>;
    subscribeEvents: (
      callback: (ev: { data: unknown }) => void,
      eventType: string,
    ) => Promise<() => Promise<void>>;
  };
  callWS: <T = unknown>(msg: Record<string, unknown>) => Promise<T>;
  language?: string;
  themes?: { darkMode: boolean };
}

@customElement("echeances-panel")
export class EcheancesPanel extends LitElement {
  @property({ attribute: false }) hass!: HomeAssistant;
  @property({ attribute: false }) panel!: { config?: unknown };
  @property({ type: Boolean, reflect: true }) narrow = false;

  @state() private _ready = false;

  async connectedCallback(): Promise<void> {
    super.connectedCallback();
    // Bloc 2 will swap this placeholder for a real `echeances/list` fetch.
    this._ready = true;
  }

  protected firstUpdated(_changed: PropertyValues): void {
    // Smoke test the WS bridge early so a connection problem is visible.
    if (this.hass?.callWS) {
      // Fire-and-forget: result unused in Bloc 1.
      this.hass.callWS({ type: "echeances/list" }).catch(() => undefined);
    }
  }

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
    .placeholder {
      padding: 24px;
      border-radius: var(--ha-card-border-radius, 12px);
      background: var(--card-background-color, #fff);
      color: var(--secondary-text-color, #555);
      font-style: italic;
      text-align: center;
    }
  `;

  render() {
    return html`
      <header>
        <h1>Échéances</h1>
      </header>
      <div class="placeholder">
        ${this._ready
          ? "Panneau prêt. La liste des échéances arrive au bloc 2."
          : "Chargement…"}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "echeances-panel": EcheancesPanel;
  }
}
