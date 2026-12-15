### Added

- A quote check for fact tables (`pnpm content:fact-quote-check`): every quote on a row must be
  found word for word in its cited source. It reads a short list of extra official hosts that
  the item quote checker never uses. Run on the biology table: 167 of 171 rows pass; four rows
  citing one USGS page could not be fetched (S8).

### Changed

- A verified fact row's quote check must have been run on the row's current quotes (S8).
