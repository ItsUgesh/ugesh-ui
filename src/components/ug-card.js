import { upgradeProperty } from '../utils/upgrade-property.js';

const template = document.createElement('template');
template.innerHTML = `
  <style>
    /*
     * The host is the query container. An element cannot be styled by a query
     * against itself, so the rules in @container target .card inside it.
     */
    :host {
      display: block;
      container-type: inline-size;
    }

    :host([hidden]),
    [hidden] {
      display: none !important;
    }

    .card {
      display: grid;
      overflow: hidden;
      border: 1px solid var(--ug-color-border, #cbd2e0);
      border-radius: var(--ug-radius, 0.5rem);
      background: var(--ug-color-surface, #ffffff);
      color: var(--ug-color-text, #172033);
    }

    .media {
      position: relative;
      aspect-ratio: 16 / 9;
    }

    .body {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      min-width: 0;
      padding: 1.25rem;
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      margin-top: auto;
      padding-top: 0.5rem;
    }

    /* ::slotted() matches only the slotted element, never its descendants. */
    ::slotted([slot="image"]) {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    ::slotted([slot="title"]) {
      margin: 0;
      font-size: 1.25rem;
      line-height: 1.25;
    }

    ::slotted(p) {
      margin: 0;
    }

    /* 30rem of card width, whatever the viewport width is. */
    @container (min-width: 30rem) {
      :host(:not([stacked])) .card.has-media {
        grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
      }

      :host(:not([stacked])) .media {
        aspect-ratio: auto;
        min-height: 13rem;
      }

      .body {
        padding: 1.5rem;
      }
    }
  </style>
  <article class="card" part="card">
    <div class="media" part="media" hidden><slot name="image"></slot></div>
    <div class="body" part="body">
      <div part="title" hidden><slot name="title"></slot></div>
      <div part="content" hidden><slot></slot></div>
      <div class="actions" part="actions" hidden><slot name="actions"></slot></div>
    </div>
  </article>
`;

/**
 * A content card that responds to its own width instead of the viewport.
 *
 * Below 30rem the image sits above the text. From 30rem they sit side by side.
 * Regions without slotted content are hidden, so they leave no empty gaps.
 *
 * The host uses `container-type: inline-size`, so its width never comes from
 * its content. In a shrink-to-fit parent, give it a width or `flex: 1`.
 *
 * @element ug-card
 *
 * @attr {boolean} stacked - Keeps the stacked layout at every width.
 *
 * @slot image - Image, cropped to fill the media area.
 * @slot title - Heading. Pass a real heading so the level fits your page.
 * @slot - Main content.
 * @slot actions - Buttons or links.
 *
 * @csspart card - The outer container.
 * @csspart media - The image area.
 * @csspart body - The wrapper around title, content and actions.
 * @csspart title - The title area.
 * @csspart content - The main content area.
 * @csspart actions - The actions row.
 *
 * @cssprop [--ug-color-surface=#ffffff] - Background.
 * @cssprop [--ug-color-text=#172033] - Text colour.
 * @cssprop [--ug-color-border=#cbd2e0] - Border colour.
 * @cssprop [--ug-radius=0.5rem] - Corner radius.
 *
 * @example
 * <ug-card>
 *   <img slot="image" src="lake.svg" alt="A lake below mountains">
 *   <h3 slot="title">Rara Lake</h3>
 *   <p>The largest lake in Nepal.</p>
 *   <ug-button slot="actions">Read more</ug-button>
 * </ug-card>
 */
export class UgCard extends HTMLElement {
  /** @type {HTMLElement} */
  #card;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.append(template.content.cloneNode(true));
    this.#card = root.querySelector('.card');
  }

  connectedCallback() {
    upgradeProperty(this, 'stacked');
    // slotchange bubbles, so one listener on the root covers all four slots.
    this.shadowRoot.addEventListener('slotchange', this.#updateRegions);
    this.#updateRegions();
  }

  disconnectedCallback() {
    this.shadowRoot.removeEventListener('slotchange', this.#updateRegions);
  }

  /**
   * Keeps the stacked layout at every width. Reflects to the attribute, and
   * CSS does the rest through :host([stacked]).
   * @type {boolean}
   */
  get stacked() {
    return this.hasAttribute('stacked');
  }

  set stacked(value) {
    this.toggleAttribute('stacked', Boolean(value));
  }

  /** Hides each region whose slot has no real content. */
  #updateRegions = () => {
    for (const slot of this.shadowRoot.querySelectorAll('slot')) {
      const hasContent = slot
        .assignedNodes({ flatten: true })
        .some(
          (node) =>
            node.nodeType === Node.ELEMENT_NODE ||
            (node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== '')
        );
      slot.parentElement.hidden = !hasContent;

      if (slot.name === 'image') {
        this.#card.classList.toggle('has-media', hasContent);
      }
    }
  };
}

customElements.define('ug-card', UgCard);
