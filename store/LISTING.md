# Chrome Web Store listing

Everything the Chrome Web Store developer dashboard asks for, in the order its tabs ask. Paste
each answer into its field. The detailed description is plain text: the store doesn't format
markdown, so it's written without any.

## Package

Upload `dist/HiddenReveal-<version>.zip`, made by `python store/build_zip.py`. The store reads
the name, version, short description and icons from `manifest.json` inside it.

## Store listing tab

**Description** (the detailed description):

```
HiddenReveal shows, right on the page, the text that screen reader users and sighted users experience differently, so you can check that it says what it should.

Each finding goes in as a marker next to the element it belongs to, for example "[hidden] $19.99 [/hidden]" or "[aria-label] Close dialog [/aria-label]". A screen reader reads each marker in its place as you move through the page, and a sighted user sees it there too.

Each marker says in words whether its content is on screen: a marker for content that isn't on screen has "not displayed" or "screen reader only" in its label. Markers are also highlighted, as a visual extra: yellow when everything in the marker is on screen, and light blue when something isn't. Both are black text on a light background, well above the WCAG AA contrast ratio.

What it can show:
- Text hidden with aria-hidden
- Text inside inert elements, which stays on screen but can't be reached by screen readers, the keyboard or the mouse
- Screen reader only text: text clipped, shrunk or moved off screen
- aria-label, aria-labelledby and aria-describedby (with the text they point to), and aria-description
- alt and title
- Any other attributes you name, such as data-tooltip or aria-roledescription

Keyboard shortcuts:
- Alt+Shift+H shows or removes markers.
- Alt+Shift+S opens or closes the settings pane. The toolbar button does the same.
You can change them at chrome://extensions/shortcuts.

The settings pane has an Open sample page button. The sample page has one section for each kind of content, with an example built the way real sites do it and the markers to expect.

HiddenReveal is experimental. It works on the main page, not inside iframes or shadow DOM, and content a page adds later needs another run.

Privacy: HiddenReveal runs only on the tab you use it on, only when you press its shortcut or button. It collects nothing and sends nothing anywhere. Your settings are kept by Chrome.

Source code and issues: https://github.com/TheIdeaPlace/HiddenReveal
```

**Category:** Developer Tools.

**Language:** English.

**Graphic assets:**
- Store icon: `icons/icon-128.png`
- Screenshots: `store/screenshot-1-markers.png` (screen reader only markers on the sample
  page) and `store/screenshot-2-settings.png` (the settings pane). Both 1280 by 800.
- Small promo tile: `store/promo-small-440x280.png`
- Marquee promo tile: none.

**Additional fields:** (leave Official URL empty: it only takes sites verified in Google Search Console, and theideaplace.net isn't)
- Homepage URL: https://github.com/TheIdeaPlace/HiddenReveal
- Support URL: https://github.com/TheIdeaPlace/HiddenReveal/issues

## Privacy tab

**Single purpose description:**

```
Shows, inline on the current page, text that screen reader users and sighted users experience differently: text hidden with aria-hidden or inert, screen reader only text, and accessibility attributes such as aria-label and alt.
```

**Permission justifications:**

- activeTab:
  ```
  HiddenReveal reads and marks up only the tab the user is on, and only when the user presses its keyboard shortcut or toolbar button. activeTab grants that access for that tab at that moment, so the extension needs no access to any site in advance.
  ```
- scripting:
  ```
  Used to inject the extension's own reveal.js into the active tab when the user presses the shortcut or toolbar button. That script finds the hidden text and inserts the markers.
  ```
- storage:
  ```
  Saves the user's choices in the settings pane (which kinds of content to show, and the options) so they apply the next time.
  ```

**Are you using remote code?** No, I am not using remote code. Everything runs from files in the
package.

**Data usage:** check none of the kinds of data. HiddenReveal collects and transmits nothing.
Then check all three certifications: no selling or transferring data to third parties, no
use unrelated to the single purpose, and no use for creditworthiness or lending.

**Privacy policy URL:** https://github.com/TheIdeaPlace/HiddenReveal#privacy. The store asked
for one even though HiddenReveal handles no user data, so it points at the README's Privacy section.

## Distribution tab

- **Payments:** free.
- **Visibility:** Unlisted, while it's experimental. Anyone with the link can install it; it
  doesn't appear in search. Switch to Public later from the same tab.
- **Regions:** all regions.

## Test instructions tab (optional)

```
No sign-in needed. Open any page and press Alt+Shift+H to show markers, or the toolbar button to open the settings pane. The settings pane's Open sample page button opens a page with an example of each kind of content.
```
