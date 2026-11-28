/**
 * <echeance-form> — form fields for create/edit, with inline validation.
 *
 * Pure native inputs styled via HA CSS vars (no ha-* dependency). The parent
 * <echeance-dialog> calls `getValues()` on submit which returns a CreatePayload
 * or null (if validation fails; the form then displays the error inline).
 */
import { css, html, LitElement } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { Echeance } from "../types";
import type { CreatePayload } from "../utils/ws-client";

@customElement("echeance-form")
export class EcheanceForm extends LitElement {
  /** Pass an existing échéance to pre-fill (edit mode); omit for a blank form (create). */
  @property({ attribute: false }) initial: Echeance | null = null;

  @state() private _name = "";
  @state() private _category = "";
  @state() private _dueDate = "";
  @state() private _amount = "";
  @state() private _note = "";
  @state() private _recurrent = false;
  @state() private _recValue = "1";
  @state() private _recUnit: "months" | "years" = "years";
  @state() private _error = "";

  connectedCallback(): void {
    super.connectedCallback();
    this._reset();
  }

  /** Public API: parent calls this to reset form state after save/cancel. */
  reset(): void {
    this._reset();
  }

  private _reset(): void {
    const i = this.initial;
    this._name = i?.name ?? "";
    this._category = i?.category ?? "";
    this._dueDate = i?.due_date ?? "";
    this._amount = i?.amount != null ? String(i.amount) : "";
    this._note = i?.note ?? "";
    this._recurrent = !!i?.recurrence;
    if (i?.recurrence) {
      this._recValue = String(i.recurrence.value);
      this._recUnit = i.recurrence.unit;
    } else {
      this._recValue = "1";
      this._recUnit = "years";
    }
    this._error = "";
  }

  /** Public API: parent calls this on primary action click. Returns null on invalid. */
  getValues(): CreatePayload | null {
    const name = this._name.trim();
    if (!name) {
      this._error = "Le nom est obligatoire.";
      return null;
    }
    if (!this._dueDate) {
      this._error = "La date est obligatoire.";
      return null;
    }

    let amount: number | null = null;
    if (this._amount.trim()) {
      const parsed = parseFloat(this._amount.replace(",", "."));
      if (Number.isNaN(parsed)) {
        this._error = "Le montant n'est pas un nombre valide.";
        return null;
      }
      amount = parsed;
    }

    let recurrence: CreatePayload["recurrence"] = null;
    if (this._recurrent) {
      const v = parseInt(this._recValue, 10);
      if (!Number.isFinite(v) || v <= 0) {
        this._error =
          "La valeur de récurrence doit être un entier positif.";
        return null;
      }
      recurrence = { value: v, unit: this._recUnit };
    }

    this._error = "";
    return {
      name,
      due_date: this._dueDate,
      category: this._category.trim() || null,
      amount,
      note: this._note.trim() || null,
      recurrence,
    };
  }

  static styles = css`
    :host {
      display: block;
    }
    .error {
      padding: 10px 12px;
      margin-bottom: 12px;
      border-radius: 6px;
      background: rgba(var(--rgb-error-color, 219, 68, 55), 0.12);
      color: var(--error-color, #db4437);
      border: 1px solid var(--error-color, #db4437);
      font-size: 13px;
    }
    .field {
      display: flex;
      flex-direction: column;
      margin-bottom: 14px;
    }
    .field label {
      font-size: 12px;
      font-weight: 500;
      color: var(--secondary-text-color, #727272);
      margin-bottom: 4px;
    }
    .field label .req {
      color: var(--error-color, #db4437);
    }
    .field input,
    .field textarea,
    .field select {
      font: inherit;
      padding: 8px 10px;
      border-radius: 6px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #000);
      box-sizing: border-box;
    }
    .field input:focus,
    .field textarea:focus,
    .field select:focus {
      outline: none;
      border-color: var(--primary-color, #03a9f4);
      box-shadow: 0 0 0 2px rgba(var(--rgb-primary-color, 3, 169, 244), 0.15);
    }
    .field textarea {
      resize: vertical;
      min-height: 56px;
    }
    .recurrence {
      padding: 12px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: 8px;
      margin-top: 8px;
    }
    .recurrence-toggle {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      margin-bottom: 10px;
    }
    .recurrence-toggle input[type="checkbox"] {
      margin: 0;
      accent-color: var(--primary-color, #03a9f4);
    }
    .recurrence-fields {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
  `;

  render() {
    return html`
      ${this._error ? html`<div class="error">${this._error}</div>` : ""}

      <div class="field">
        <label>Nom <span class="req">*</span></label>
        <input
          type="text"
          autocomplete="off"
          .value=${this._name}
          @input=${(e: Event) =>
            (this._name = (e.target as HTMLInputElement).value)}
          placeholder="Ex: Assurance voiture"
        />
      </div>

      <div class="field">
        <label>Catégorie</label>
        <input
          type="text"
          autocomplete="off"
          .value=${this._category}
          @input=${(e: Event) =>
            (this._category = (e.target as HTMLInputElement).value)}
          placeholder="Ex: Assurance"
        />
      </div>

      <div class="field">
        <label>Date d'échéance <span class="req">*</span></label>
        <input
          type="date"
          .value=${this._dueDate}
          @input=${(e: Event) =>
            (this._dueDate = (e.target as HTMLInputElement).value)}
        />
      </div>

      <div class="field">
        <label>Montant (€)</label>
        <input
          type="number"
          step="0.01"
          inputmode="decimal"
          .value=${this._amount}
          @input=${(e: Event) =>
            (this._amount = (e.target as HTMLInputElement).value)}
          placeholder="Ex: 420.50"
        />
      </div>

      <div class="field">
        <label>Note</label>
        <textarea
          .value=${this._note}
          @input=${(e: Event) =>
            (this._note = (e.target as HTMLTextAreaElement).value)}
          placeholder="Ex: Prélèvement auto le 15"
        ></textarea>
      </div>

      <div class="recurrence">
        <label class="recurrence-toggle">
          <input
            type="checkbox"
            .checked=${this._recurrent}
            @change=${(e: Event) =>
              (this._recurrent = (e.target as HTMLInputElement).checked)}
          />
          Récurrente
        </label>

        ${this._recurrent
          ? html`
              <div class="recurrence-fields">
                <div class="field">
                  <label>Toutes les</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    .value=${this._recValue}
                    @input=${(e: Event) =>
                      (this._recValue = (e.target as HTMLInputElement).value)}
                  />
                </div>
                <div class="field">
                  <label>Unité</label>
                  <select
                    .value=${this._recUnit}
                    @change=${(e: Event) => {
                      this._recUnit = (e.target as HTMLSelectElement).value as
                        | "months"
                        | "years";
                    }}
                  >
                    <option value="months">Mois</option>
                    <option value="years">Années</option>
                  </select>
                </div>
              </div>
            `
          : ""}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "echeance-form": EcheanceForm;
  }
}
