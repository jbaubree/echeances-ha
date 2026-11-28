/**
 * <confirm-dialog> — generic yes/no modal.
 *
 * Minimal overlay with title + message + Cancel/Confirm buttons. Dispatches
 * `confirm` or `cancel` CustomEvents. The parent is responsible for closing
 * by flipping `.open` back to false in response.
 */
import { css, html, LitElement } from "lit";
import { customElement, property } from "lit/decorators.js";

export type ConfirmVariant = "default" | "danger";

@customElement("confirm-dialog")
export class ConfirmDialog extends LitElement {
  @property({ type: Boolean, reflect: true }) open = false;
  @property() title = "Confirmer";
  @property() message = "";
  @property() confirmLabel = "Confirmer";
  @property() cancelLabel = "Annuler";
  @property() variant: ConfirmVariant = "default";

  private _emit(type: "confirm" | "cancel"): void {
    this.dispatchEvent(
      new CustomEvent(type, { bubbles: true, composed: true }),
    );
  }

  private _onBackdropClick(): void {
    this._emit("cancel");
  }

  private _onKeydown(e: KeyboardEvent): void {
    if (e.key === "Escape") {
      e.stopPropagation();
      this._emit("cancel");
    }
  }

  static styles = css`
    :host {
      display: none;
    }
    :host([open]) {
      display: block;
    }
    .overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10000;
      padding: 16px;
      box-sizing: border-box;
    }
    .modal {
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #000);
      border-radius: var(--ha-card-border-radius, 12px);
      width: 100%;
      max-width: 420px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
      overflow: hidden;
    }
    header {
      padding: 16px 20px 0;
    }
    header h2 {
      margin: 0 0 8px;
      font-size: 17px;
      font-weight: 500;
    }
    .message {
      padding: 0 20px 16px;
      font-size: 14px;
      color: var(--secondary-text-color, #727272);
    }
    footer {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      padding: 12px 20px;
      border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.08));
    }
    button {
      font: inherit;
      padding: 8px 16px;
      border-radius: 6px;
      cursor: pointer;
      border: 1px solid transparent;
    }
    button.secondary {
      background: transparent;
      color: var(--primary-text-color, #000);
      border-color: var(--divider-color, rgba(0, 0, 0, 0.2));
    }
    button.secondary:hover {
      background: var(--divider-color, rgba(0, 0, 0, 0.05));
    }
    button.primary {
      background: var(--primary-color, #03a9f4);
      color: var(--text-primary-color, #fff);
    }
    button.primary.danger {
      background: var(--error-color, #db4437);
    }
    button.primary:hover {
      filter: brightness(0.95);
    }
  `;

  render() {
    if (!this.open) return html``;
    return html`
      <div
        class="overlay"
        @click=${this._onBackdropClick}
        @keydown=${this._onKeydown}
        tabindex="-1"
      >
        <div
          class="modal"
          role="alertdialog"
          aria-modal="true"
          aria-label=${this.title}
          @click=${(e: Event) => e.stopPropagation()}
        >
          <header><h2>${this.title}</h2></header>
          ${this.message
            ? html`<div class="message">${this.message}</div>`
            : ""}
          <footer>
            <button
              class="secondary"
              type="button"
              @click=${() => this._emit("cancel")}
            >
              ${this.cancelLabel}
            </button>
            <button
              class="primary ${this.variant === "danger" ? "danger" : ""}"
              type="button"
              @click=${() => this._emit("confirm")}
            >
              ${this.confirmLabel}
            </button>
          </footer>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "confirm-dialog": ConfirmDialog;
  }
}
