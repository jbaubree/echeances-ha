/**
 * <echeance-status-chip> — colored pill showing an échéance's temporal status.
 *
 * Colour + text (daltonism-safe): red/overdue, orange/imminent, amber/upcoming,
 * neutral/future. All colours come from HA theme CSS variables + their rgb
 * variants (for the translucent background).
 */
import { css, html, LitElement } from "lit";
import { customElement, property } from "lit/decorators.js";
import {
  severityFromDelta,
  statusLabel,
  type StatusSeverity,
} from "../utils/date-helpers";

@customElement("echeance-status-chip")
export class EcheanceStatusChip extends LitElement {
  @property({ type: Number }) delta = 0;

  static styles = css`
    :host {
      display: inline-flex;
      align-items: center;
      padding: 2px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 500;
      line-height: 1.5;
      border: 1px solid transparent;
      white-space: nowrap;
    }
    :host([severity="overdue"]) {
      background: rgba(var(--rgb-error-color, 219, 68, 55), 0.15);
      color: var(--error-color, #db4437);
      border-color: var(--error-color, #db4437);
    }
    :host([severity="imminent"]) {
      background: rgba(var(--rgb-warning-color, 255, 160, 0), 0.18);
      color: var(--warning-color, #ffa000);
      border-color: var(--warning-color, #ffa000);
    }
    :host([severity="upcoming"]) {
      background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.14);
      color: var(--primary-color, #03a9f4);
      border-color: var(--primary-color, #03a9f4);
    }
    :host([severity="future"]) {
      background: var(--divider-color, rgba(0, 0, 0, 0.08));
      color: var(--secondary-text-color, #727272);
      border-color: transparent;
    }
  `;

  render() {
    const severity: StatusSeverity = severityFromDelta(this.delta);
    // Reflect severity as an attribute so the host-level CSS picks the right palette.
    this.setAttribute("severity", severity);
    return html`${statusLabel(this.delta)}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "echeance-status-chip": EcheanceStatusChip;
  }
}
