import '../src/index.js';
import { equal, runAll, settle, test } from './runner.js';

/** Clicks the native button inside a ug-button. */
const press = (button) => button.shadowRoot.querySelector('button').click();

/** Counts how often an event reaches a target. */
const count = (target, type) => {
  const calls = { total: 0 };
  target.addEventListener(type, () => (calls.total += 1));
  return calls;
};

/* ug-button */

test('button reflects the disabled property to the attribute', (fixture) => {
  fixture.innerHTML = '<ug-button>Save</ug-button>';
  const button = fixture.firstElementChild;
  button.disabled = true;
  equal(button.hasAttribute('disabled'), true);
  button.disabled = false;
  equal(button.hasAttribute('disabled'), false);
});

test('button does not fire ug-press while disabled', (fixture) => {
  fixture.innerHTML = '<ug-button disabled>Save</ug-button>';
  const presses = count(fixture, 'ug-press');
  press(fixture.firstElementChild);
  equal(presses.total, 0);
});

test('button fires once after being moved several times', (fixture) => {
  fixture.innerHTML = '<ug-button>Save</ug-button><p></p>';
  const button = fixture.firstElementChild;
  const presses = count(fixture, 'ug-press');
  for (let i = 0; i < 3; i += 1) fixture.append(button);
  press(button);
  equal(presses.total, 1);
});

test('ug-press leaves an outer shadow root', (fixture) => {
  const outer = document.createElement('div');
  fixture.append(outer);
  const root = outer.attachShadow({ mode: 'open' });
  root.innerHTML = '<ug-button>Save</ug-button>';
  const presses = count(fixture, 'ug-press');
  press(root.firstElementChild);
  equal(presses.total, 1);
});

test('button submits a valid form and respects validation', (fixture) => {
  fixture.innerHTML =
    '<form><input name="a" required><ug-button type="submit">Go</ug-button></form>';
  const form = fixture.firstElementChild;
  form.addEventListener('submit', (event) => event.preventDefault());
  const submits = count(form, 'submit');
  press(form.querySelector('ug-button'));
  equal(submits.total, 0, 'submits while invalid');
  form.elements.a.value = 'x';
  press(form.querySelector('ug-button'));
  equal(submits.total, 1, 'submits when valid');
});

test('button resets a form', (fixture) => {
  fixture.innerHTML =
    '<form><input name="a" value="old"><ug-button type="reset">Reset</ug-button></form>';
  const form = fixture.firstElementChild;
  form.elements.a.value = 'new';
  press(form.querySelector('ug-button'));
  equal(form.elements.a.value, 'old');
});

test('button follows a disabled fieldset', async (fixture) => {
  fixture.innerHTML = '<fieldset disabled><ug-button>Save</ug-button></fieldset>';
  const inner = fixture.querySelector('ug-button').shadowRoot.querySelector('button');
  await settle();
  equal(inner.disabled, true);
  fixture.firstElementChild.disabled = false;
  await settle();
  equal(inner.disabled, false);
});

/* ug-card */

const columns = (card) =>
  getComputedStyle(card.shadowRoot.querySelector('.card')).gridTemplateColumns.split(' ').length;

test('card layout follows its own width', async (fixture) => {
  fixture.innerHTML =
    '<div><ug-card><div slot="image"></div><h2 slot="title">Title</h2></ug-card></div>';
  const card = fixture.querySelector('ug-card');
  card.parentElement.style.width = '20rem';
  await settle();
  equal(columns(card), 1, 'columns when narrow');
  card.parentElement.style.width = '40rem';
  await settle();
  equal(columns(card), 2, 'columns when wide');
  card.stacked = true;
  await settle();
  equal(columns(card), 1, 'columns when stacked');
});

test('card hides empty regions and shows them when filled', async (fixture) => {
  fixture.innerHTML = '<ug-card><p>Text</p></ug-card>';
  const card = fixture.firstElementChild;
  const actions = card.shadowRoot.querySelector('[part="actions"]');
  equal(actions.hidden, true, 'hidden when empty');
  card.insertAdjacentHTML('beforeend', '<a slot="actions" href="#">Open</a>');
  await settle();
  equal(actions.hidden, false, 'hidden when filled');
});

/* ug-tabs */

const tabsMarkup = `
  <ug-tabs label="Test">
    <button slot="tab">One</button>
    <button slot="tab" disabled>Two</button>
    <button slot="tab">Three</button>
    <div slot="panel">1</div>
    <div slot="panel">2</div>
    <div slot="panel">3</div>
  </ug-tabs>`;

const key = (tab, name) =>
  tab.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, composed: true }));

test('tabs connect each tab to its panel', (fixture) => {
  fixture.innerHTML = tabsMarkup;
  const tab = fixture.querySelector('[slot="tab"]');
  const panel = fixture.querySelector('[slot="panel"]');
  equal(tab.getAttribute('aria-controls'), panel.id);
  equal(panel.getAttribute('aria-labelledby'), tab.id);
});

test('tabs move with arrow keys, skip disabled tabs and wrap', (fixture) => {
  fixture.innerHTML = tabsMarkup;
  const tabs = fixture.querySelector('ug-tabs');
  const [first, , third] = tabs.querySelectorAll('[slot="tab"]');
  key(first, 'ArrowRight');
  equal(tabs.selected, 2, 'after ArrowRight');
  equal(document.activeElement, third, 'focus');
  key(third, 'ArrowRight');
  equal(tabs.selected, 0, 'after wrapping');
});

test('tabs never open the panel of a disabled tab', (fixture) => {
  fixture.innerHTML = tabsMarkup;
  const tabs = fixture.querySelector('ug-tabs');
  tabs.selected = 1;
  const panels = tabs.querySelectorAll('[slot="panel"]');
  equal(panels[1].hidden, true, 'disabled panel hidden');
  equal(panels[0].hidden, false, 'first panel hidden');
});

test('ug-tab-change fires for users, not for code', (fixture) => {
  fixture.innerHTML = tabsMarkup;
  const tabs = fixture.querySelector('ug-tabs');
  const changes = count(tabs, 'ug-tab-change');
  tabs.selected = 2;
  equal(changes.total, 0, 'after code');
  tabs.querySelector('[slot="tab"]').click();
  equal(changes.total, 1, 'after click');
});

runAll();
