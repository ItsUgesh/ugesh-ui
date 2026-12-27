/**
 * Re-applies a property that was set before the element was defined.
 *
 * If a page runs `el.disabled = true` before `customElements.define()`, the
 * value is stored on the instance and hides the setter on the class.
 * Deleting it and assigning it again sends the value through the setter.
 *
 * @param {HTMLElement} element - The custom element instance.
 * @param {string} name - The property name.
 * @returns {void}
 */
export function upgradeProperty(element, name) {
  if (Object.hasOwn(element, name)) {
    const value = element[name];
    delete element[name];
    element[name] = value;
  }
}
