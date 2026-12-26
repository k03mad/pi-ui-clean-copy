# Changelog

## [0.5.1]

### Changed

- Updated development dependencies.

## [0.5.0]

### Added

- Copy plain text without extra margins or terminal line wraps, including long URLs in error messages. Thanks to [@Labyrinth0419](https://github.com/Labyrinth0419) for [#7](https://github.com/k03mad/pi-ui-clean-copy/pull/7)!

## [0.4.2]

### Fixed

- Copying from `@k03mad/pi-ui-edit` 0.3.2 or later now rejoins wrapped text and split words while preserving spaces and actual line breaks.

## [0.4.1]

### Fixed

- Selecting and copying your own messages now skips the card margins. Copying rejoins wrapped lines and handles code and tables the same way as in assistant replies.

## [0.4.0]

### Added

- Select code in edit diffs without line numbers, change markers or separators. Copying removes shared indentation while preserving nested indentation and blank lines.
- Copy tool output without the card margin, keeping the indentation of the output itself.

### Changed

- Fullscreen selections now highlight text and code without filling empty lines or the unused space to the right.

## [0.3.1]

### Fixed

- Copying part of a wrapped table cell no longer adds spaces at the edges of the selection.
- Repeated `/reload` calls no longer accumulate selection handlers when used with `pi-ui-rounded` 0.2.5 or later.

## [0.3.0]

### Changed

- **Breaking:** Requires Pi 1.11.0 or later. Copying wrapped text and selecting table cells work again in fullscreen mode.

## [0.2.0]

### Added

- Drag across table cells to select rows, columns or a rectangle and copy them as tab-separated values for spreadsheets.

### Changed

- Selecting text inside a wrapped table cell now highlights only that text, without borders or neighboring cells.

## [0.1.7]

### Changed

- The README and Pi package gallery compare pasted commands with and without the extension side by side.

## [0.1.6]

### Changed

- Updated the README menu and package link. Both Before and After screenshots are now visible without expanding a section.

## [0.1.5]

### Changed

- Updated development dependencies.

## [0.1.4]

### Changed

- The README menu now links to npm packages on npm and repositories on GitHub.

## [0.1.3]

### Changed

- The README and Pi package gallery now share the same SVG screenshot.

## [0.1.2]

### Changed

- Simplified how copied selections join wrapped lines and table cells and fall back to Pi’s built-in copy behavior.

## [0.1.1]

### Changed

- Updated development dependencies.

## [0.1.0]

- Initial release.
