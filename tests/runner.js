/** @type {{name: string, run: (fixture: HTMLElement) => void|Promise<void>}[]} */
const tests = [];

/**
 * Registers a test.
 *
 * @param {string} name - What the test proves.
 * @param {(fixture: HTMLElement) => void|Promise<void>} run - Test body. It
 *   gets an empty element to render into.
 */
export function test(name, run) {
  tests.push({ name, run });
}

/**
 * Throws when two values differ.
 *
 * @param {unknown} actual
 * @param {unknown} expected
 * @param {string} [message]
 */
export function equal(actual, expected, message = 'value') {
  if (!Object.is(actual, expected)) {
    throw new Error(`${message}: expected ${expected}, got ${actual}`);
  }
}

/** Waits until layout, observers and slotchange events have settled. */
export const settle = () =>
  new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

/** Runs every test in order and writes the results to the page. */
export async function runAll() {
  const fixture = document.querySelector('#fixture');
  const results = document.querySelector('#results');
  let failed = 0;

  for (const { name, run } of tests) {
    const item = document.createElement('li');
    try {
      await run(fixture);
      item.textContent = `Pass: ${name}`;
    } catch (error) {
      failed += 1;
      item.className = 'fail';
      item.textContent = `Fail: ${name} (${error.message})`;
    }
    results.append(item);
    fixture.replaceChildren();
  }

  document.querySelector('#summary').textContent =
    `${tests.length - failed} of ${tests.length} tests passed`;
}
