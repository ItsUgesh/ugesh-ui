# ugesh-ui

A small library of native Web Components: `ug-button`, `ug-card` and `ug-tabs`.
Plain JavaScript as ES modules, with no framework, no dependencies and no build step.

**Demo:** https://itsugesh.github.io/ugesh-ui/

## Run it locally

ES modules do not load from `file://`, so use any static server:

```bash
git clone https://github.com/ItsUgesh/ugesh-ui.git
cd ugesh-ui
npx serve .
```

## Run the tests

Open `/tests/` on the local server. The tests run in the browser on a page with no dependencies, and a summary appears at the top.

## Use it

```html
<link rel="stylesheet" href="src/tokens.css"> <!-- optional theme -->
<script type="module" src="src/index.js"></script>

<ug-card>
  <img slot="image" src="lake.svg" alt="A lake below mountains">
  <h3 slot="title">Rara Lake</h3>
  <p>The largest lake in Nepal.</p>
  <ug-button slot="actions">Read more</ug-button>
</ug-card>
```

You can also import one component: `import './src/components/ug-button.js'`.

## `<ug-button>`

| Attribute / property | Type | Default | Description |
|---|---|---|---|
| `variant` | `primary` \| `secondary` | `primary` | Visual style |
| `type` | `button` \| `submit` \| `reset` | `button` | What it does in a form |
| `disabled` | boolean | `false` | Blocks interaction. A disabled parent `<fieldset>` does the same. |

| Slot | Content |
|---|---|
| default | Label |

| Event | Detail | Description |
|---|---|---|
| `ug-press` | `{ variant }` | Activated by mouse, touch or keyboard. Bubbles, composed. |

**Parts:** `button`

**Custom properties:** `--ug-color-accent`, `--ug-color-on-accent`, `--ug-radius`

## `<ug-card>`

The image sits above the text below 30rem of card width, and beside it from 30rem.
The viewport width is not involved.

| Attribute / property | Type | Default | Description |
|---|---|---|---|
| `stacked` | boolean | `false` | Keeps the stacked layout at every width |

| Slot | Content |
|---|---|
| `image` | Image, cropped to fill |
| `title` | Heading, at the level that fits your page |
| default | Main content |
| `actions` | Buttons or links |

**Parts:** `card`, `media`, `body`, `title`, `content`, `actions`

**Custom properties:** `--ug-color-surface`, `--ug-color-text`, `--ug-color-border`, `--ug-radius`

**Events:** none

## `<ug-tabs>`

```html
<ug-tabs label="Trip details">
  <button slot="tab" type="button">Route</button>
  <button slot="tab" type="button">Packing</button>
  <div slot="panel">Seven days on foot.</div>
  <div slot="panel">Boots, layers, water filter.</div>
</ug-tabs>
```

| Attribute | Property | Type | Default | Description |
|---|---|---|---|---|
| `selected` | `selected` | number | `0` | Index of the selected tab. A missing or disabled tab falls back to the first enabled one. |
| `label` | none | string | none | Accessible name of the tab list |

| Slot | Content |
|---|---|
| `tab` | `<button>` elements, in order |
| `panel` | One panel per tab, in the same order |

| Event | Detail | Description |
|---|---|---|
| `ug-tab-change` | `{ index }` | The user selected another tab. Bubbles, composed. |

| Key | Action |
|---|---|
| Left / Right | Previous / next tab, wrapping around |
| Home / End | First / last tab |

**Parts:** `tablist`, `panels`

**Custom properties:** `--ug-color-accent`, `--ug-color-text`, `--ug-color-muted`, `--ug-color-border`

## Theming

`src/tokens.css` has a light and a dark theme. Set `data-theme="dark"` on `<html>` or any wrapper.

```css
/* Custom properties inherit through the shadow root. */
.brand {
  --ug-color-accent: #0f766e;
}

/* Parts style one exposed internal element. */
ug-button::part(button) {
  border-radius: 99px;
}
```

## Design decisions

- **The card's host is the query container.** An element cannot be styled by a query against itself, so the queries style the elements inside it.
- **Tabs and panels stay in the light DOM.** ARIA id references do not cross a shadow boundary.
- **The button is form-associated.** A native submit button inside a shadow root cannot reach a form outside it, so `ug-button` uses `ElementInternals`.
- **Events are composed.** They can leave every shadow root they are nested in.
- **Tokens have fallbacks in each component.** Defaults are not declared on `:host`, because that would override values inherited from the page.

## Known limits

- `ug-button` does not send its own name and value with a form.
- Pressing Enter in a form with several text fields does not submit it, because browsers look for a native submit button.
- `ug-tabs` does not notice when a tab is disabled later. Set `selected` again to refresh it.
- `ug-card` needs a width from its parent, because `inline-size` containment ignores the width of its content.
