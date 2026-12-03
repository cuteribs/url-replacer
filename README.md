# URL Replacer

<img src="icon.svg" width="64" align="right" alt="">

A tiny Chrome extension that redirects URLs by your own rules **before the request is sent** — using Chrome's
[`declarativeNetRequest`](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest) API.
No content scripts, no background page work per request, no tracking.

![Rules](store/screenshot-1.png)

## Features

- Four rule modes: **exact**, **wildcard**, **URL pattern**, **regex** (RE2)
- First enabled matching rule wins — drag to reorder
- Enable / disable rules without deleting them
- Search, edit dialog with live **Test Rule Match**
- Import / export rules as JSON
- Loop guard: a URL that already looks like a rule's destination is never redirected again

## Rule modes

| Mode | Source | Destination |
|------|--------|-------------|
| Exact | `https://google.com` | `https://bing.com` |
| Wildcard — `*` matches anything, `$1`, `$2`… in destination | `https://*.wikipedia.org/wiki/*` | `https://$1.m.wikipedia.org/wiki/$2` |
| URL pattern — `{{name}}` matches one path segment | `https://github.com/{{user}}/{{repo}}` | `https://gitlab.com/{{user}}/{{repo}}` |
| Regex — [RE2 syntax](https://github.com/google/re2/wiki/Syntax), groups as `$1`… | `^https://www\.amazon\.com/.+/dp/([A-Z0-9]{10}).*` | `https://www.amazon.com/dp/$1` |

## Install

- **Chrome Web Store:** _coming soon_
- **From source:** open `chrome://extensions`, enable *Developer mode*, click *Load unpacked*, select this folder.

Click the toolbar icon to open the rules page. Changes apply after **Save Changes**.

## Import / export format

A JSON array of rules. `name` and `enabled` are optional (default: no name, enabled).

```json
[
  { "name": "Mobile Wikipedia", "enabled": true, "mode": "wildcard",
    "from": "https://*.wikipedia.org/wiki/*", "to": "https://$1.m.wikipedia.org/wiki/$2" }
]
```

Import replaces the current list (nothing is applied until you save).

## Limits

- Regex must be RE2-compatible (no look-arounds or back-references); the page rejects unsupported ones on save.
- Each rule uses up to 2 regex DNR rules (redirect + loop guard); Chrome allows 1000 regex rules, so ~500 rules max.
- The loop guard also prevents chaining one rule's output into another rule.

## Development

```sh
node test.mjs     # rule compiler tests
```

Files: `compile.js` (rules → DNR), `options.html/js` (UI), `background.js` (toolbar click → options page).

### Packaging

```sh
tar -a -cf dist/url-replacer.zip manifest.json background.js compile.js options.html options.js icon.svg icons
```

Store listing text, permission justifications, and images live in [`store/`](store/listing.md).
Privacy policy: [PRIVACY.md](PRIVACY.md).

## Credits

Made by Cuteribs. Icons from [Lucide](https://lucide.dev) (ISC License).
