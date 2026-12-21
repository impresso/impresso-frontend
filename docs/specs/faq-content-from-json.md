# FAQ content loaded from JSON

The FAQ page and the info buttons read their content from a JSON document fetched at runtime
instead of the bundled `src/assets/faqpage.json`. Updating the FAQ no longer requires rebuilding or
redeploying the application.

## Source

Configure the JSON URL through `VITE_FAQ_JSON_URL`:

```text
VITE_FAQ_JSON_URL="http://localhost:4000/faq/data.json"
```

If the variable is unset or empty, no request is made, a warning is logged, and the FAQ stays
empty.

## Document format

The document is keyed by language code. Each language holds a list of groups, and each group holds
a list of FAQ items:

```json
{
  "en": {
    "groups": [
      {
        "title": "About the impresso project",
        "faq": [
          {
            "id": "who-is-behind-impresso",
            "title": "Who is behind Impresso?",
            "summary": "Short answer, rendered as HTML.",
            "description": ["<p>Full answer, rendered as HTML.</p>"]
          }
        ]
      }
    ]
  }
}
```

| Field | Description |
| --- | --- |
| `groups[].title` | Section heading on the FAQ page. |
| `groups[].faq[].id` | Unique identity. Used as the anchor on the FAQ page and as the `name` of an info button. |
| `groups[].faq[].title` | Question shown as a heading. |
| `groups[].faq[].summary` | Short answer, rendered as HTML. |
| `groups[].faq[].description` | Full answer, as HTML. An array is joined with `<br/>`. |

The application adds a "Which version of Impresso am I using?" group to the end of the FAQ page
itself. It is not part of the JSON document.

## Runtime behavior

- The document is requested at most once per page load. Every consumer shares the same request, so
  opening the FAQ page and mounting hundreds of info buttons trigger a single fetch.
- A failed request is logged and not retried until the page is reloaded. Otherwise every mounted
  info button would retry the request.
- The FAQ page renders no sections until the document arrives. It then renders the sections for the
  active language. If the active language is missing from the document, the page renders no
  sections.
- The `#<id>` hash in the URL scrolls to the matching FAQ item once the document has loaded.
- An info button looks up its `name` in the active language. When no FAQ item matches:
  - it shows `defaultContent` as its summary, if the button sets one;
  - otherwise it shows its `name` as the title with no summary;
  - a warning is logged only after the document has loaded, so buttons do not warn while the
    document is still pending.
- Info buttons render before the document arrives. They show their `defaultContent` or `name`
  until the FAQ content is available.

## Implementation

The shared loader is the `useFaqContent` composable in `src/composables/useFaqContent.ts`. It
returns:

- `faqContent`: the raw document, or `null` until loaded.
- `faqContentsMap`: a flattened lookup `{ [language]: { [id]: item } }`.
- `loadFaqContent()`: starts the request on first call and returns the same promise on later calls.

Consumers:

- `src/pages/FaqPage.vue` renders the groups for the active language.
- `src/components/base/InfoButton.vue` looks up its item in `faqContentsMap` and calls
  `loadFaqContent()` on mount.

## Migration

The static `src/assets/faqpage.json` is no longer imported by the application. It can be deleted
once the JSON at `VITE_FAQ_JSON_URL` is confirmed to be the source of truth.
