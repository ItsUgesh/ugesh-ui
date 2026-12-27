import { upgradeProperty } from '../utils/upgrade-property.js';

/** Counter used to build unique ids for tabs and panels. */
let instances = 0;

const template = document.createElement('template');
template.innerHTML = `
  <style>
    :host {
      display: block;
      color: var(--ug-color-text, #172033);
    }

    :host([hidden]) {
      display: none;
    }

    [part="tablist"] {
      display: flex;
      gap: 0.25rem;
      overflow-x: auto;
      border-bottom: 1px solid var(--ug-color-border, #cbd2e0);
    }

    [part="panels"] {
      padding-block: 1.25rem;
    }

    ::slotted([slot="tab"]) {
      flex: none;
      min-height: 2.75rem;
      padding: 0.5rem 1rem;
      border: 0;
      border-bottom: 3px solid transparent;
      background: none;
      color: var(--ug-color-muted, #56607a);
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }

    ::slotted([slot="tab"][aria-selected="true"]) {
      border-bottom-color: var(--ug-color-accent, #1d4ed8);
      color: var(--ug-color-accent, #1d4ed8);
    }

    ::slotted([slot="tab"]:disabled) {
      opacity: 0.5;
      cursor: not-allowed;
    }

    /* Negative offset: the scrolling tablist would clip an outer ring. */
    ::slotted(:focus-visible) {
      outline: 3px solid var(--ug-color-accent, #1d4ed8);
      outline-offset: -3px;
    }
  </style>
  <div role="tablist" part="tablist"><slot name="tab"></slot></div>
  <div part="panels"><slot name="panel"></slot></div>
`;

/**
 * Tabs that follow the W3C ARIA tabs pattern with automatic activation.
 *
 * Tabs and panels stay in the light DOM on purpose. `aria-controls` and
 * `aria-labelledby` look up ids in one tree only, so a tab inside the shadow
 * root could not reference a panel outside it.
 *
 * Keyboard: Left and Right move between tabs and wrap around. Home and End
 * jump to the first and last tab. Disabled tabs are skipped.
 *
 * @element ug-tabs
 *
 * @attr {number} [selected=0] - Zero-based index of the selected tab.
 * @attr {string} label - Accessible name of the tab list.
 *
 * @slot tab - `<button>` elements, in order.
 * @slot panel - One panel per tab, in the same order.
 *
 * @csspart tablist - The row of tabs.
 * @csspart panels - The wrapper around the panels.
 *
 * @cssprop [--ug-color-accent=#1d4ed8] - Selected tab and focus ring.
 * @cssprop [--ug-color-text=#172033] - Panel text.
 * @cssprop [--ug-color-muted=#56607a] - Unselected tabs.
 * @cssprop [--ug-color-border=#cbd2e0] - Line under the tabs.
 *
 * @fires {CustomEvent<{index: number}>} ug-tab-change - Fired when the user
 *   selects another tab. Not fired when code sets `selected`. Bubbles and is
 *   composed.
 *
 * @example
 * <ug-tabs label="Trip details">
 *   <button slot="tab">Route</button>
 *   <button slot="tab">Packing</button>
 *   <div slot="panel">Seven days on foot.</div>
 *   <div slot="panel">Boots, layers, water filter.</div>
 * </ug-tabs>
 */
export class UgTabs extends HTMLElement {
  static observedAttributes = ['selected', 'label'];

  #id = ++instances;
  #tablist;
  #tabSlot;
  #panelSlot;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.append(template.content.cloneNode(true));
    this.#tablist = root.querySelector('[role="tablist"]');
    this.#tabSlot = root.querySelector('slot[name="tab"]');
    this.#panelSlot = root.querySelector('slot[name="panel"]');
  }

  connectedCallback() {
    upgradeProperty(this, 'selected');
    this.#tablist.addEventListener('click', this.#onClick);
    this.#tablist.addEventListener('keydown', this.#onKeydown);
    this.shadowRoot.addEventListener('slotchange', this.#render);
    this.#render();
  }

  disconnectedCallback() {
    this.#tablist.removeEventListener('click', this.#onClick);
    this.#tablist.removeEventListener('keydown', this.#onKeydown);
    this.shadowRoot.removeEventListener('slotchange', this.#render);
  }

  /**
   * @param {string} name - Name of the changed attribute.
   * @param {string|null} oldValue - Previous value.
   * @param {string|null} newValue - New value.
   */
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;

    if (name === 'label') {
      if (newValue === null) {
        this.#tablist.removeAttribute('aria-label');
      } else {
        this.#tablist.setAttribute('aria-label', newValue);
      }
    } else {
      this.#render();
    }
  }

  /**
   * Zero-based index of the selected tab. Reflects to the attribute.
   * @type {number}
   */
  get selected() {
    const index = Number.parseInt(this.getAttribute('selected'), 10);
    return index >= 0 ? index : 0;
  }

  set selected(index) {
    this.setAttribute('selected', String(index));
  }

  /** @returns {HTMLElement[]} The slotted tabs. */
  get #tabs() {
    return this.#tabSlot.assignedElements();
  }

  /**
   * Finds the tab to show. A missing or disabled tab falls back to the first
   * enabled one, so a panel that the user cannot reach is never open.
   *
   * @param {HTMLElement[]} tabs - The slotted tabs.
   * @returns {number} The index to select.
   */
  #resolveIndex(tabs) {
    const requested = tabs[this.selected];
    if (requested && !requested.disabled) return this.selected;
    return Math.max(0, tabs.findIndex((tab) => !tab.disabled));
  }

  /** Writes roles, states and visibility to match the selected index. */
  #render = () => {
    const tabs = this.#tabs;
    const panels = this.#panelSlot.assignedElements();
    const selected = this.#resolveIndex(tabs);

    tabs.forEach((tab, index) => {
      const isSelected = index === selected;
      tab.id ||= `ug-tabs-${this.#id}-tab-${index}`;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', String(isSelected));
      // Roving tabindex: Tab enters the list once, arrows move inside it.
      tab.tabIndex = isSelected ? 0 : -1;

      const panel = panels[index];
      if (panel) {
        panel.id ||= `ug-tabs-${this.#id}-panel-${index}`;
        tab.setAttribute('aria-controls', panel.id);
      }
    });

    panels.forEach((panel, index) => {
      panel.setAttribute('role', 'tabpanel');
      panel.tabIndex = 0;
      panel.hidden = index !== selected;
      if (tabs[index]) {
        panel.setAttribute('aria-labelledby', tabs[index].id);
      }
    });
  };

  /**
   * Selects a tab after user input and announces the change.
   *
   * @param {HTMLElement} tab - The tab to select.
   */
  #select(tab) {
    const index = this.#tabs.indexOf(tab);
    if (index === -1 || tab.getAttribute('aria-selected') === 'true') return;

    this.selected = index;
    this.dispatchEvent(
      new CustomEvent('ug-tab-change', {
        detail: { index },
        bubbles: true,
        composed: true,
      })
    );
  }

  /** @param {MouseEvent} event */
  #onClick = (event) => {
    const tab = event.target.closest('[slot="tab"]');
    if (tab && !tab.disabled) this.#select(tab);
  };

  /** @param {KeyboardEvent} event */
  #onKeydown = (event) => {
    // Leave browser shortcuts such as Alt+Left alone.
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const tabs = this.#tabs.filter((tab) => !tab.disabled);
    const current = tabs.indexOf(event.target.closest('[slot="tab"]'));
    if (current === -1) return;

    const targets = {
      ArrowRight: (current + 1) % tabs.length,
      ArrowLeft: (current - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    const next = targets[event.key];
    if (next === undefined) return;

    event.preventDefault(); // stop Home, End and arrows from scrolling
    this.#select(tabs[next]);
    tabs[next].focus();
  };
}

customElements.define('ug-tabs', UgTabs);
