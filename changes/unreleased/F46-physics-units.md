### What's new

- Physics answers now accept units the way you'd write them, such as "25 degrees C", "50 joules" or "9.8 newtons per kilogram".

### Fixed

- F46 (lead, for S8's GCSE physics items): a pupil typing a common spelling of a physics unit had the unit left in place and was marked wrong. `unitSpellings` now knows every unit S8's merged and draft physics items use (#886, #888, #893): °C (°C, degrees C, deg C, degrees Celsius), J/kg °C (J/kg°C, J/kg/°C, J/(kg °C), J kg^-1 °C^-1, J kg⁻¹ °C⁻¹, J per kg per °C, joules per kilogram per degree Celsius), J, kJ, kJ/kg, N, N/kg, N/m, N m (Nm, N·m), W, Pa, Hz, A, V, C, Ω and kg m/s, each also in words. Symbols stay case-sensitive (`j`, `kj` and `n` are not accepted for J, kJ and N), and a bare `C` is coulombs (content uses it), so it never counts as °C. Codex review of #895: short answers now read superscript powers in unit spellings the same way as in the answer, so `J kg⁻¹ °C⁻¹` is accepted there too, as it already was for numeric answers. Tests: core `answer-format.test.ts`, `answer-normalise.test.ts`.
