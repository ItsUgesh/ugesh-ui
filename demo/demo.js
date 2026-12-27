const MAX_LOG_ENTRIES = 5;

const resizable = document.querySelector('#resizable');
const widthInput = document.querySelector('#width');
const widthOutput = document.querySelector('#width-output');
const themeToggle = document.querySelector('#theme-toggle');
const toggleTarget = document.querySelector('#toggle-target');
const log = document.querySelector('#log');

/* Resizable container: the slider sets the width, the observer reports it. */
const setWidth = () => {
  resizable.style.width = `${widthInput.value}px`;
};
widthInput.addEventListener('input', setWidth);
setWidth();

const resizableCard = resizable.querySelector('ug-card');
new ResizeObserver(([entry]) => {
  widthOutput.value = `Card: ${Math.round(entry.contentRect.width)}px`;
}).observe(resizableCard);

/* Theme */
const setTheme = (theme) => {
  document.documentElement.dataset.theme = theme;
  themeToggle.textContent = theme === 'dark' ? 'Use light theme' : 'Use dark theme';
};
setTheme(matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
themeToggle.addEventListener('ug-press', () => {
  setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
});

/* Disabled state through the property, which reflects to the attribute */
document.querySelector('#toggle-disabled').addEventListener('ug-press', () => {
  toggleTarget.disabled = !toggleTarget.disabled;
  toggleTarget.textContent = toggleTarget.disabled ? 'Disabled' : 'Enabled';
});

/* Event log: bubbling brings every event up to the document. */
const addLogEntry = (event, data) => {
  const item = document.createElement('li');
  item.textContent = `${event.type} from <${event.target.localName}> ${JSON.stringify(data)}`;
  log.prepend(item);
  while (log.children.length > MAX_LOG_ENTRIES) log.lastElementChild.remove();
};
for (const type of ['ug-press', 'ug-tab-change']) {
  document.addEventListener(type, (event) => addLogEntry(event, event.detail));
}

/* Form: ug-button submits it, so validation and FormData work as usual. */
document.querySelector('#demo-form').addEventListener('submit', (event) => {
  event.preventDefault();
  addLogEntry(event, Object.fromEntries(new FormData(event.target)));
});
