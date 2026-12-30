# HiddenReveal

A Chrome and Edge extension that shows, inline on the page, text that screen reader users and sighted users experience differently. Each finding is inserted as a marker next to its element, for example "[hidden] $19.99 [/hidden]" or "[aria-label] Close dialog [/aria-label]". Your screen reader reads it in its place on the page. Each marker says in words whether its content is on screen: a marker for content that isn't on screen has "not displayed" or "screen reader only" in its label, for example "[aria-label, not displayed] Main menu [/aria-label]". Markers are also highlighted, as a visual extra: yellow when everything in the marker is on screen, and light blue when something isn't. Both are black text on a light background, well above the WCAG AA contrast ratio.

## Keyboard shortcuts

- Alt+Shift+H: show or remove markers, using your saved settings.
- Alt+Shift+S: open or close the settings pane. The toolbar button does the same.
- Escape closes the settings pane.

To change the shortcuts, go to chrome://extensions/shortcuts or edge://extensions/shortcuts. The defaults avoid Alt+Shift+K, which Accessibility Insights for Web uses.

## Settings pane

The "Show these" group has a check box for each kind of content:

- Text hidden with aria-hidden. On by default.
- Text inside inert elements. This text is visible but can't be reached by screen readers or the keyboard.
- Screen reader only text. This is text hidden visually by clipping it, shrinking it to one pixel or moving it off screen, which screen readers still read.
- aria-label
- aria-labelledby, which shows the text of the elements it points to.
- aria-describedby, which also shows the text it points to.
- aria-description
- alt
- title
- Other attributes. Type one or more attribute names in the edit field, separated by commas, for example data-tooltip or aria-roledescription. Typing a name checks the Other attributes box for you.

The "Options" group has two check boxes:

- Only content visible on screen. On by default. This skips closed menus, mobile-only navigation and other content that isn't displayed for anyone. Turn it off to include them, marked "not displayed".
- Skip attribute values that match the element's own text. On by default. For example, a link reading Home with a title of Home is skipped.

Settings are saved as you change them. The Show markers button applies them right away, the Remove markers button clears the page, and the Close button closes the pane.

## Sample page

The Open sample page button in the settings pane opens a page in a new tab with one section for each check box. Each section explains the technique, shows an example built the way real sites do it, and says what markers to expect. The keyboard shortcuts and toolbar button work on the sample page too.

## Install

### From the Chrome Web Store

Open [HiddenReveal in the Chrome Web Store](https://chromewebstore.google.com/detail/hiddenreveal/kkgdcgfkjlcbpjgkfpnaboindipeaigf) and choose Add to Chrome. It updates itself.

It works in Microsoft Edge too: on that page, Edge offers to allow extensions from other stores. Choose that, then the store's add button. The listing is unlisted for now, so it doesn't come up in the store's search; use the link.

### From the zip

To run a copy you've downloaded or built yourself instead:

1. Download the zip from the [latest release](https://github.com/TheIdeaPlace/HiddenReveal/releases/latest) and extract it into a folder you'll keep.
2. Go to chrome://extensions or edge://extensions and turn on Developer mode. That switch lets the browser load an extension from a folder instead of the store. Leave it on: Chrome turns off extensions loaded this way while it's off.
3. Choose "Load unpacked" and select the folder that contains manifest.json.

A copy installed this way doesn't update itself. Remove it before installing from the store, or before loading a newer zip, so the keyboard shortcuts are assigned again.

## Privacy

HiddenReveal runs only on the tab you use it on, and only when you press its shortcut or toolbar button. It collects nothing and sends nothing anywhere. Your settings are saved by the browser, with the extension's storage permission.

## Limitations

- Works on the main page only, not inside iframes or shadow DOM components.
- Content added after you run it, such as items loaded while scrolling, isn't marked until you run it again.
- Browsers don't allow extensions on their own pages, such as edge:// pages, or in the extension stores.
- Attributes on elements inside aria-hidden or inert content are skipped, since that content isn't exposed anyway. Turn on the aria-hidden or inert options to see it.
- Hidden elements with no text, such as most decorative icons, are skipped.

## Building

`python store/build_zip.py` makes `dist/HiddenReveal-<version>.zip`, the package for the Chrome Web Store and GitHub releases. `store/make_images.py` makes the icons and promo tile, and `store/make_screenshots.py` the store screenshots. `store/LISTING.md` has everything the store's dashboard asks for.
