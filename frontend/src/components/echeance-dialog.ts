/**
 * <echeance-dialog> — modal overlay wrapping <echeance-form> for create/edit.
 *
 * The parent sets `.open`, `.mode`, and `.echeance` (for edit), then listens
 * for the `dialog-closed` event. Submission calls echeances/create or
 * echeances/update via the WS client; on success, the echeances_updated bus
 * event refreshes the list in the parent — no need to pass the result back.
 */
import { css, html, LitElement, type PropertyValues } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import type { Echeance, HomeAssistant } from "../types";
import { createEcheance, updateEcheance } from "../utils/ws-client";
import "./echeance-form";
import type { EcheanceForm } from "./echeance-form";

export type DialogMode = "create" | "edit";

@customElement("echeance-dialog")
export class EcheanceDialog extends LitElement {
  @property({ attribute: false }) hass!: HomeAssistant;
  @property({ type: Boolean, reflect: true }) open = false;
  @property() mode: DialogMode = "create";
  @property({ attribute: false }) echeance: Echeance | null = null;

  @state() private _submitting = false;
  @state() private _submitError = "";

  @query("echeance-form") private _form?: EcheanceForm;

  protected updated(changed: PropertyValues): void {
    // Re-seed the form whenever we flip to open or swap the échéance.
    if (
      (changed.has("open") && this.open) ||
      (changed.has("echeance") && this.open)
    ) {
      this._submitError = "";
      this._form?.reset();
    }
  }

  private _close(reason: "cancel" | "submit"): void {
    this.open = false;
    this._submitting = false;
    this._submitError = "";
    this.dispatchEvent(
      new CustomEvent("dialog-closed", {
        detail: { reason },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _onBackdropClick(): void {
    if (!this._submitting) this._close("cancel");
  }

  private _onKeydown(e: KeyboardEvent): void {
    if (e.key === "Escape" && !this._submitting) {
      e.stopPropagation();
      this._close("cancel");
    }
  }

  private async _onSubmit(): Promise<void> {
    if (!this._form) return;
    const values = this._form.getValues();
    if (!values) return; // form shows its own inline error
    this._submitting = true;
    this._submitError = "";
    try {
      if (this.mode === "create") {
        await createEcheance(this.hass, values);
      } else if (this.echeance) {
        await updateEcheance(this.hass, this.echeance.id, values);
      }
      this._close("submit");
    } catch (err) {
      this._submitting = false;
      this._submitError = String(err);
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
      z-index: 9999;
      padding: 16px;
      box-sizing: border-box;
    }
    .modal {
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #000);
      border-radius: var(--ha-card-border-radius, 12px);
      width: 100%;
      max-width: 520px;
      max-height: calc(100vh - 32px);
      display: flex;
      flex-direction: column;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
    }
    header {
      padding: 16px 20px;
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.08));
    }
    header h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 500;
    }
    .body {
      padding: 20px;
      overflow-y: auto;
      flex: 1 1 auto;
    }
    .submit-error {
      padding: 10px 12px;
      margin: 0 20px 12px;
      border-radius: 6px;
      background: rgba(var(--rgb-error-color, 219, 68, 55), 0.12);
      color: var(--error-color, #db4437);
      font-size: 13px;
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
    button:disabled {
      opacity: 0.5;
      cursor: wait;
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
    button.primary:hover {
      filter: brightness(0.95);
    }
    @media (max-width: 600px) {
      .modal {
        max-width: 100%;
        max-height: 100vh;
        border-radius: 0;
        height: 100vh;
      }
    }
  `;

  render() {
    if (!this.open) return html``;
    const title =
      this.mode === "create" ? "Nouvelle échéance" : "Modifier l'échéance";
    return html`
      <div
        class="overlay"
        @click=${this._onBackdropClick}
        @keydown=${this._onKeydown}
        tabindex="-1"
      >
        <div
          class="modal"
          role="dialog"
          aria-modal="true"
          aria-label=${title}
          @click=${(e: Event) => e.stopPropagation()}
        >
          <header>
            <h2>${title}</h2>
          </header>
          <div class="body">
            <echeance-form .initial=${this.echeance}></echeance-form>
          </div>
          ${this._submitError
            ? html`<div class="submit-error">${this._submitError}</div>`
            : ""}
          <footer>
            <button
              class="secondary"
              type="button"
              ?disabled=${this._submitting}
              @click=${() => this._close("cancel")}
            >
              Annuler
            </button>
            <button
              class="primary"
              type="button"
              ?disabled=${this._submitting}
              @click=${this._onSubmit}
            >
              ${this._submitting ? "…" : "Enregistrer"}
            </button>
          </footer>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "echeance-dialog": EcheanceDialog;
  }
}
