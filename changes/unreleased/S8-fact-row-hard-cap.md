### Fixed

- `pnpm content:fact-rows`: the US$5 cap is now a hard stop. Every model call carries an output
  limit, a row starts only if the worst case of both its calls fits in what is left, and each
  call's charge is written to the spend record before it is sent and again when it returns, so a
  run that fails part-way never loses a charge (S8).
