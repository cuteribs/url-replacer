# Chrome Web Store listing — URL Replacer

Copy/paste material for the [Developer Dashboard](https://chrome.google.com/webstore/devconsole).

## Package

`dist/url-replacer.zip` — build with the command in the README (Packaging).

## Store listing

**Name:** URL Replacer

**Summary** (≤132 chars):
Redirect URLs by your own rules — exact, wildcard, URL pattern or regex — before the request is sent.

**Category:** Tools (alt: Developer Tools)  **Language:** English

**Description:**

```
URL Replacer redirects URLs using rules you define — before the request is even sent.

Rule modes
• Exact — https://google.com → https://bing.com
• Wildcard — https://*.wikipedia.org/wiki/* → https://$1.m.wikipedia.org/wiki/$2
• URL pattern — https://github.com/{{user}}/{{repo}} → https://gitlab.com/{{user}}/{{repo}}
• Regex (RE2) — ^https://www\.amazon\.com/.+/dp/([A-Z0-9]{10}).* → https://www.amazon.com/dp/$1

Features
• First enabled matching rule wins — drag rules to reorder
• Enable or disable rules without deleting them
• Search rules, edit in a dialog, and test a URL against a rule instantly
• Import and export rules as JSON
• Built-in loop protection

Fast and private
Redirects are handled by Chrome's declarativeNetRequest engine. The extension does not read pages
or your browsing history, makes no network requests, and stores your rules only on your device.
```

**Graphic assets**

| Asset | File |
|-------|------|
| Store icon 128×128 | `icons/icon128.png` (96px artwork + 16px padding) |
| Screenshot 1280×800 | `store/screenshot-1.png` — rule list |
| Screenshot 1280×800 | `store/screenshot-2.png` — edit dialog with live test |
| Small promo tile 440×280 | `store/promo-small-440x280.png` |

## Privacy practices tab

**Single purpose:**
Redirect URLs that match user-defined rules to another URL.

**Permission justifications:**

| Permission | Justification |
|------------|---------------|
| `declarativeNetRequest` | Applies the user's redirect rules to matching requests inside Chrome's network stack. |
| `storage` | Saves the user's rules locally so they persist across browser restarts. |
| Host permission `<all_urls>` | Users write rules for any site they choose; Chrome requires host access to the request URL for a declarativeNetRequest redirect. The extension never reads page content. |

**Remote code:** No, I am not using remote code.

**Data usage:** Collects none of the listed data types. Certify all three disclosures
(no selling, no unrelated use, no creditworthiness use).

**Privacy policy URL:** public URL of `PRIVACY.md` (e.g. the GitHub file link once the repo is pushed).
