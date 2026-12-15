# DRAFT: A-Level Physics equations and constants for the owner's sign-off (unapproved)

> **Unapproved.** A numbered list for the owner to read (S9, 2026-12-09). No question uses it
> and nothing is "verified". An approval counts only when the lead records it from the owner's
> own words.
>
> **Now also data (2026-12-11).** Lines 1 to 79 are in
> `content/standard-results/alevel-physics.json`, one draft result per line, in this order. Each
> statement is built from this page's own cells, and
> `scripts/content/alevel-physics-results.test.mjs` rebuilds it from this page, so **a changed
> word in a numbered row here fails the test**: change the row and the data together, and only
> with the owner's say. Part E, the parked equations and the constants with no source are not
> in the data.
>
> **How to read it.** For each line: is the equation right as written, are the symbols and
> units right, and is it the form you want students to see? Tick, correct, or strike out. Lines
> are numbered once, 1 to 79, so they can be approved by number ("1 to 16 yes, 46 reword").
>
> **Where the lines come from.** No AQA, Pearson or OCR document was opened. Sources and terms:
> `docs/research/alevel-physics-sources-terms-2026-12.md`. The list has four parts, strongest
> source first:
>
> - **Part A (1 to 16):** the DfE A-level document writes the equation itself. Quoted.
> - **Part B (17 to 33):** the DfE GCSE document states it, and the owner signed it off for GCSE
>   on 2026-12-08. A-Level builds on GCSE, and the lead ruled that the GCSE citation may back
>   an A-Level result.
> - **Part C (34 to 39):** constants, from BIPM, with exact values.
> - **Part D (40 to 79):** the DfE A-level document names the topic but **no permitted source
>   writes the equation**. These were written by the build session from general physics
>   knowledge and are **not quoted from any source**. Each would need the owner's individual
>   approval, as the GCSE chemistry formulas did (decision 0008). The lead confirmed this route.

Units are SI, with names and symbols as in the BIPM SI Brochure (9th edition, V4.01): base
units Table 2 (printed page 126), named derived units Table 4 (page 133). "Level" is AS or
A-Level only, from the DfE's bold type (provisional; see `docs/design/alevel-physics-topic-map.md`).
"Ref" is the leaf in the topic map.

DfE A-level document: "GCE AS and A level subject content for biology, chemistry, physics and
psychology", April 2014,
https://assets.publishing.service.gov.uk/media/5a807949e5274a2e8ab50599/Science_AS_and_level_formatted.pdf.
Quotes are as the PDF text extracts them, so a superscript appears as a spaced digit ("mc 2").

## Part A: equations the DfE A-level document writes out

| #   | Equation                                                                        | Symbols and SI units                                                                                                                                                 | Level                                                             | DfE quote (page)                                                                                                           | Ref           |
| --- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------- |
| 1   | F = ma (mass constant)                                                          | F resultant force, newton (N); m mass, kilogram (kg); a acceleration, m s⁻²                                                                                          | AS                                                                | "use of F = ma when mass is constant" (12)                                                                                 | DfE-A3.39.2.1 |
| 2   | F = mv²/r = mrω² (circular motion at constant speed)                            | F resultant force towards the centre, N; m mass, kg; v speed, m s⁻¹; r radius, metre (m); ω angular velocity, rad s⁻¹                                                | A-Level                                                           | "application of F = ma = mv 2 /r = mrω 2 to motion in a circle at constant speed" (13)                                     | DfE-A3.39.5.2 |
| 3   | a = −ω²x (simple harmonic motion)                                               | a acceleration, m s⁻²; ω angular frequency, rad s⁻¹; x displacement from equilibrium, m                                                                              | A-Level                                                           | "quantitative treatment using a = – ω²x and its solution x = A cos ωt" (13)                                                | DfE-A3.39.6.2 |
| 4   | x = A cos ωt (simple harmonic motion)                                           | x displacement, m; A amplitude, m; ω angular frequency, rad s⁻¹; t time, second (s)                                                                                  | A-Level                                                           | same line as 3 (13)                                                                                                        | DfE-A3.39.6.2 |
| 5   | I = Δq/Δt                                                                       | I current, ampere (A); Δq charge that flows, coulomb (C); Δt time taken, s                                                                                           | AS                                                                | "electric current as rate of flow of charge, I = Δq/Δ t" (13)                                                              | DfE-A3.41.1.1 |
| 6   | pV = NkT (ideal gas)                                                            | p pressure, pascal (Pa); V volume, m³; N number of molecules (no unit); k the Boltzmann constant, J K⁻¹; T thermodynamic temperature, kelvin (K)                     | A-Level                                                           | "ideal gases; pV = NkT" (14)                                                                                               | DfE-A3.43.1.1 |
| 7   | Energy for a temperature change = mcΔθ                                          | energy, joule (J); m mass, kg; c specific heat capacity, J kg⁻¹ K⁻¹; Δθ temperature change, K                                                                        | A-Level                                                           | "energy required for temperature change = mcΔθ" (14)                                                                       | DfE-A3.43.2.2 |
| 8   | E = mc² (nuclear processes)                                                     | E energy, J; m mass, kg; c speed of light in vacuum, m s⁻¹                                                                                                           | A-Level                                                           | "E = mc 2 applied to nuclear processes" (15)                                                                               | DfE-A3.44.3.2 |
| 9   | Induced emf = rate of change of magnetic flux linkage                           | emf, volt (V); flux linkage, weber (Wb); time, s. In words only: the DfE gives no symbols and no sign here                                                           | A-Level                                                           | "emf equals rate of change of magnetic flux linkage" (15)                                                                  | DfE-A3.45.3.3 |
| 10  | p = mv                                                                          | p momentum, kg m s⁻¹; m mass, kg; v velocity, m s⁻¹                                                                                                                  | AS                                                                | "calculate the momentum p of an object by substituting the values for mass m and velocity v into the equation p = mv" (34) | DfE-A6c.C.2.3 |
| 11  | v = u + at (constant acceleration)                                              | v final velocity, m s⁻¹; u initial velocity, m s⁻¹; a acceleration, m s⁻²; t time, s                                                                                 | AS                                                                | "solve kinematic equations for constant acceleration such as v = u + at and s = ut + ½ at 2" (35)                          | DfE-A6c.C.2.4 |
| 12  | s = ut + ½at² (constant acceleration)                                           | s displacement, m; u initial velocity, m s⁻¹; a acceleration, m s⁻²; t time, s                                                                                       | AS                                                                | same line as 11 (35)                                                                                                       | DfE-A6c.C.2.4 |
| 13  | N = N₀e^(−λt) (radioactive decay)                                               | N number of undecayed nuclei at time t; N₀ number at t = 0; λ decay constant, s⁻¹; t time, s                                                                         | A-Level                                                           | "solve for unknowns in decay problems such as N = N 0 e - λ t" (33)                                                        | DfE-A6c.C.0.5 |
| 14  | F ∝ Δp/Δt                                                                       | F resultant force, N; Δp change in momentum, kg m s⁻¹; Δt time taken, s. A proportionality as the DfE prints it (the equation form, F = Δp/Δt, is parked at the end) | AS                                                                | "recognise the significance of the symbols in the expression F ∝ ∆ p /∆ t" (34)                                            | DfE-A6c.C.2.1 |
| 15  | Energy stored by a capacitor = area under its voltage-charge graph              | energy, J; voltage (potential difference), V; charge, C                                                                                                              | AS (the DfE line is not bold, though capacitance is A-Level only) | "recognise that for a capacitor the area under a voltage-charge graph is equivalent to the energy stored" (36)             | DfE-A6c.C.3.8 |
| 16  | Velocity at an instant = gradient of the tangent to the displacement-time graph | velocity, m s⁻¹; displacement, m; time, s                                                                                                                            | AS                                                                | "understand that the gradient of the tangent of a displacement–time graph gives the velocity at a point in time" (35)      | DfE-A6c.C.3.7 |

Left out of Part A: the DfE's "Δ x /Δ t = – λ x" (page 36, skill C.3.9) is an example of a kind
of equation; the DfE does not say what x stands for, so it is not listed as a physics equation.

## Part B: equations the DfE GCSE document states, already signed off for GCSE

The DfE A-level document says (paragraph 3, page 3): "AS and A level science specifications
must build on the skills, knowledge and understanding set out in the GCSE criteria/content for
science." That paragraph is the **scope citation** for every line in this part (lead's ruling,
2026-12-09): an A-Level line may rest on the DfE GCSE equation list as its stating citation,
with this "build on" paragraph beside it. These seventeen lines are word for word the GCSE
standard results in
`content/standard-results/gcse-physics.json`, which quote the DfE GCSE document "Biology,
Chemistry and Physics: GCSE subject content", Appendix 1 (pages 46 and 47), and which the owner
signed off on 2026-12-08. They are listed because an A-Level bullet needs them. Symbols are not
in the DfE GCSE lines; the usual symbols are added here for the owner to confirm.

| #   | Equation (GCSE result, signed off)                                                                                     | DfE GCSE quote (page): the stating citation                                                                                      | Usual symbols and SI units                                     | A-Level bullet that needs it                                                 |
| --- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 17  | Kinetic energy = 0.5 × mass × speed²                                                                                   | "kinetic energy = 0.5 x mass x (speed) 2" (46)                                                                                   | E_k = ½mv²; E_k in J, m in kg, v in m s⁻¹                      | DfE-A3.39.3.2 (exchanges between gravitational potential and kinetic energy) |
| 18  | Gravitational potential energy = mass × height × gravitational field strength (g)                                      | "potential energy = mass x height x gravity constant (g)" (46)                                                                   | ΔE_p = mgΔh; E_p in J, m in kg, g in N kg⁻¹, h in m            | DfE-A3.39.3.2                                                                |
| 19  | Work done = force × distance (along the line of action of the force)                                                   | "work done = force x distance (along the line of action of the force)" (46)                                                      | W = Fs; W in J, F in N, s in m                                 | DfE-A3.39.3.1 (work done for constant forces)                                |
| 20  | Power = work done ÷ time                                                                                               | "power = work done ÷ time" (46)                                                                                                  | P = W/t; P in watt (W), W in J, t in s                         | DfE-A3.41.4.3 (power dissipated)                                             |
| 21  | Efficiency = output energy transfer ÷ input energy transfer                                                            | "efficiency = output energy transfer ÷ input energy transfer" (46)                                                               | no unit (a ratio or a percentage)                              | DfE-A6c.C.0.3 ("calculate efficiency of devices")                            |
| 22  | Weight = mass × gravitational field strength (g)                                                                       | "gravity force = mass x gravity constant (g)" (46)                                                                               | W = mg; W in N, m in kg, g in N kg⁻¹                           | DfE-A3.45.1.2 (gravitational force)                                          |
| 23  | Force exerted by a spring = extension × spring constant                                                                | "force exerted by a spring = extension x spring constant" (46)                                                                   | F = kΔL; F in N, k in N m⁻¹, ΔL in m                           | DfE-A3.40.2 (force-extension graphs)                                         |
| 24  | Energy transferred in stretching = 0.5 × spring constant × extension²                                                  | "energy transferred in stretching = 0.5 x spring constant x (extension) 2" (47)                                                  | E = ½k(ΔL)²; E in J                                            | DfE-A3.40.2 (energy stored)                                                  |
| 25  | Distance travelled = speed × time                                                                                      | "distance travelled = speed x time" (46)                                                                                         | s = vt; s in m, v in m s⁻¹, t in s                             | DfE-A3.39.1.1 (constant velocity)                                            |
| 26  | Acceleration = change in velocity ÷ time                                                                               | "acceleration = change in velocity ÷ time" (46)                                                                                  | a = Δv/Δt; a in m s⁻²                                          | DfE-A3.39.1.1                                                                |
| 27  | (Final velocity)² − (initial velocity)² = 2 × acceleration × distance                                                  | "(final velocity) 2 - (initial velocity) 2 = 2 x acceleration x distance" (47)                                                   | v² = u² + 2as                                                  | DfE-A3.39.1.1 (kinematic equations)                                          |
| 28  | Wave speed = frequency × wavelength                                                                                    | "wave speed = frequency x wavelength" (46)                                                                                       | v = fλ (c = fλ for light); v in m s⁻¹, f in hertz (Hz), λ in m | DfE-A3.42.2 and 42.3 (waves)                                                 |
| 29  | Potential difference = current × resistance                                                                            | "potential difference = current x resistance" (46)                                                                               | V = IR; V in volt (V), I in A, R in ohm (Ω)                    | DfE-A3.41.3.1 and 41.3.3 (resistance, Ohm's law)                             |
| 30  | Power = potential difference × current = current² × resistance                                                         | "power = potential difference x current = (current) 2 x resistance" (46)                                                         | P = VI = I²R; P in W                                           | DfE-A3.41.4.3 (power dissipated)                                             |
| 31  | Energy transferred = power × time = charge flow × potential difference                                                 | "energy transferred = power x time = charge flow x potential difference" (46)                                                    | E = Pt = QV; E in J, Q in C                                    | DfE-A3.41.2.2 (potential difference in terms of energy transfer)             |
| 32  | Density = mass ÷ volume                                                                                                | "density = mass ÷ volume" (46)                                                                                                   | ρ = m/V; ρ in kg m⁻³, m in kg, V in m³                         | DfE-A6c.C.0.1 (units; the DfE names no density bullet at A-Level)            |
| 33  | Force on a conductor carrying a current at right angles to a magnetic field = magnetic flux density × current × length | "force on a conductor (at right angles to a magnetic field) carrying a current: = magnetic flux density x current x length" (47) | F = BIl; F in N, B in tesla (T), I in A, l in m                | DfE-A3.45.2.1 (force on a straight wire)                                     |

GCSE results not carried over (no A-Level DfE bullet names them): moment of a force, pressure,
pressure in a liquid column, the gas law at constant temperature, specific latent heat, the two
transformer equations, charge flow = current × time (the same as line 5).

## Part C: constants

The DfE A-level document has no list of constants. It prints one value, as an example of
standard form: "c = 3.00 x 10 8 m s –1" (page 33, skill C.0.2).

Exact values are from BIPM, "The International System of Units (SI)", 9th edition (V4.01),
https://doi.org/10.59161/AUEZ1291, Creative Commons Attribution 4.0. Table 1 is on printed
page 124. The table keeps the exact BIPM value, and a second column gives the
three-figure value that questions state in their text (lead's ruling, 2026-12-09). **The
rounding is ours** (three significant figures, the precision the DfE uses for c). The owner is
asked to approve both columns.

| #   | Constant                             | Symbol | Value as BIPM states it                                           | Value given in questions (three figures; rounding ours) | SI unit | Where BIPM states it                                     | Needed by                                  |
| --- | ------------------------------------ | ------ | ----------------------------------------------------------------- | ------------------------------------------------------- | ------- | -------------------------------------------------------- | ------------------------------------------ |
| 34  | Speed of light in vacuum             | c      | 299 792 458 (exact)                                               | 3.00 × 10⁸                                              | m s⁻¹   | Table 1 (page 124)                                       | Lines 8, 28; the DfE's own example         |
| 35  | Planck constant                      | h      | 6.626 070 15 × 10⁻³⁴ (exact)                                      | 6.63 × 10⁻³⁴                                            | J s     | Table 1 (page 124)                                       | Lines 64 and 65 (photon model)             |
| 36  | Elementary charge                    | e      | 1.602 176 634 × 10⁻¹⁹ (exact)                                     | 1.60 × 10⁻¹⁹                                            | C       | Table 1 (page 124)                                       | Charges of particles in fields (line 78)   |
| 37  | Boltzmann constant                   | k      | 1.380 649 × 10⁻²³ (exact)                                         | 1.38 × 10⁻²³                                            | J K⁻¹   | Table 1 (page 124)                                       | Lines 6 and 63                             |
| 38  | Standard acceleration due to gravity | gₙ     | "980.665 cm/s2", which is 9.806 65 m s⁻² (the conversion is ours) | 9.81                                                    | m s⁻²   | Appendix 1, declaration of the 3rd CGPM, 1901 (page 154) | Lines 18 and 22                            |
| 39  | Zero of the Celsius scale            | T₀     | 273.15 K, with t = T − T₀                                         | 273                                                     | K       | Section 2.3.1, the kelvin (page 129)                     | DfE-A3.43.1.2 (absolute zero), lines 6, 63 |

Notes on the constants:

- Line 38 is a conventional standard value, not the local value of g. GCSE questions state g in
  the question ("Use g = 10 N/kg"). Proposal: A-Level questions also state the value to use.
- **No permitted source found yet** for: the gravitational constant G, the permittivity of free
  space ε₀, the masses of the electron, proton and neutron, and the atomic mass unit. BIPM gives
  no values for them. They are needed by lines 69 to 76 and by mass-difference calculations
  (DfE-A3.44.3.3). Until a source is agreed, a question would have to state the value it uses,
  and that value would itself need a source. **Left out, not filled in from memory.**
- The Avogadro constant and the molar gas constant are not needed by the DfE physics content,
  which writes the gas law with N and k (line 6).

## Part D: equations the DfE names by topic but no permitted source writes

**Not quoted from any source.** Written by the build session. The DfE reference shows only
that the topic is on the course. Five lines that go past what a DfE bullet clearly names are
parked at the end of this document, unnumbered (lead's ruling, 2026-12-09).

**Wording notes from the owner's review (relayed by the lead, 2026-12-09).** Conditions and
equivalent forms were added to ten lines: 50, 53, 62, 71, 73, 74, 75, 76, 77 and 79. The
equations themselves are unchanged. Every added condition or form is **ours**, like the rest of
this part: no permitted source states it. The sources stay exactly as before; no board
document and no other source list was used. This note records wording only: an approval counts
only when the lead records it.

| #   | Equation                                                                                      | Symbols and SI units                                                                                                                                                               | Level   | DfE bullet that names the topic                                                   |
| --- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | --------------------------------------------------------------------------------- |
| 40  | s = ½(u + v)t (constant acceleration)                                                         | s displacement, m; u, v initial and final velocity, m s⁻¹; t time, s                                                                                                               | AS      | DfE-A3.39.1.1 "use of kinematic equations in one dimension"                       |
| 41  | W = Fs cos θ                                                                                  | W work done, J; F force, N; s displacement, m; θ angle between force and displacement                                                                                              | AS      | DfE-A3.39.3.1 "including force not along the line of motion"                      |
| 42  | Total momentum before = total momentum after (no external force)                              | momentum, kg m s⁻¹                                                                                                                                                                 | AS      | DfE-A3.39.4.2 "principle of conservation of momentum"                             |
| 43  | ω = v/r                                                                                       | ω angular velocity, rad s⁻¹; v speed, m s⁻¹; r radius, m                                                                                                                           | A-Level | DfE-A3.39.5.1 "radian measure of angle and angular velocity"                      |
| 44  | ω = 2π/T = 2πf                                                                                | T period, s; f frequency, Hz                                                                                                                                                       | A-Level | DfE-A3.39.5.1                                                                     |
| 45  | a = v²/r = rω² (centripetal acceleration)                                                     | a acceleration towards the centre, m s⁻²                                                                                                                                           | A-Level | DfE-A3.39.5.2; follows from line 2 by dividing by m                               |
| 46  | T = 2π/ω (period of simple harmonic motion)                                                   | T period, s; ω angular frequency, rad s⁻¹                                                                                                                                          | A-Level | DfE-A3.39.6.2                                                                     |
| 47  | Stress = F/A                                                                                  | stress, Pa; F force, N; A cross-sectional area, m²                                                                                                                                 | AS      | DfE-A3.40.1 "stress, strain, Young modulus"                                       |
| 48  | Strain = ΔL/L                                                                                 | no unit; ΔL extension, m; L original length, m                                                                                                                                     | AS      | DfE-A3.40.1                                                                       |
| 49  | Young modulus = stress ÷ strain                                                               | Young modulus, Pa                                                                                                                                                                  | AS      | DfE-A3.40.1                                                                       |
| 50  | Energy stored = ½FΔL. Holds only where force is proportional to extension                     | energy, J; F force, N; ΔL extension, m. Then also E = ½k(ΔL)², k the spring constant in N m⁻¹ (line 24). In general, the energy stored is the area under the force-extension graph | AS      | DfE-A3.40.2 "force-extension graphs, energy stored"                               |
| 51  | ε = E/Q (emf)                                                                                 | ε emf, V; E energy transferred to the charge by the source, J; Q charge, C                                                                                                         | AS      | DfE-A3.41.2.1 "definition of emf"                                                 |
| 52  | V = W/Q (potential difference)                                                                | V potential difference, V; W energy transferred, J; Q charge, C                                                                                                                    | AS      | DfE-A3.41.2.2; the same relation as line 31                                       |
| 53  | ε = I(R + r)                                                                                  | ε emf, V; I current, A; R load resistance, Ω; r internal resistance, Ω. Equivalent forms: ε = V + Ir and V = ε − Ir, where V is the terminal potential difference, V               | AS      | DfE-A3.41.2.1 "concept of internal resistance"                                    |
| 54  | R = V/I (definition of resistance)                                                            | R resistance, Ω; V potential difference, V; I current, A                                                                                                                           | AS      | DfE-A3.41.3.1; the same relation as line 29                                       |
| 55  | ρ = RA/L (resistivity)                                                                        | ρ resistivity, Ω m; R resistance, Ω; A cross-sectional area, m²; L length, m                                                                                                       | AS      | DfE-A3.41.3.2 "resistivity"                                                       |
| 56  | Series: R = R₁ + R₂ + …                                                                       | resistances, Ω                                                                                                                                                                     | AS      | DfE-A3.41.4.2 "resistances in series and parallel circuits"                       |
| 57  | Parallel: 1/R = 1/R₁ + 1/R₂ + …                                                               | resistances, Ω                                                                                                                                                                     | AS      | DfE-A3.41.4.2                                                                     |
| 58  | P = V²/R                                                                                      | P power, W; V potential difference, V; R resistance, Ω                                                                                                                             | AS      | DfE-A3.41.4.3; follows from lines 29 and 30                                       |
| 59  | V_out = V_in × R₂/(R₁ + R₂) (potential divider)                                               | V_out potential difference across R₂, V; V_in supply potential difference, V                                                                                                       | AS      | DfE-A3.41.4.4 "potential divider circuits"                                        |
| 60  | C = Q/V (capacitance)                                                                         | C capacitance, farad (F); Q charge, C; V potential difference, V                                                                                                                   | A-Level | DfE-A3.41.5.1 "capacitance: definition"                                           |
| 61  | E = ½QV = ½CV² = Q²/(2C)                                                                      | E energy stored, J                                                                                                                                                                 | A-Level | DfE-A3.41.5.2 "energy of a capacitor"; ½QV is the area in line 15                 |
| 62  | Q = Q₀e^(−t/RC), for a discharging capacitor; time constant = RC                              | Q charge at time t, C; Q₀ initial charge, C; R resistance, Ω; C capacitance, F; RC in s. V and I follow the same form: V = V₀e^(−t/RC) and I = I₀e^(−t/RC)                         | A-Level | DfE-A3.41.5.3; the DfE names the "time constant for capacitor discharge" (C.3.10) |
| 63  | Mean translational kinetic energy of a molecule = (3/2)kT                                     | energy, J; k Boltzmann constant, J K⁻¹; T temperature, K                                                                                                                           | A-Level | DfE-A3.43.1.3 "temperature and average molecular kinetic energy"                  |
| 64  | E = hf (photon energy)                                                                        | E energy of one photon, J; h Planck constant, J s; f frequency, Hz                                                                                                                 | AS      | DfE-A3.44.1.1 "photon model"                                                      |
| 65  | λ = h/p (de Broglie wavelength)                                                               | λ wavelength, m; h Planck constant, J s; p momentum, kg m s⁻¹                                                                                                                      | AS      | DfE-A3.44.1.3 "wave-particle duality, particle diffraction"                       |
| 66  | A = λN (activity)                                                                             | A activity, becquerel (Bq); λ decay constant, s⁻¹; N number of undecayed nuclei                                                                                                    | A-Level | DfE-A3.44.2.3 "activity of radioactive sources"                                   |
| 67  | Half-life = ln 2 ÷ λ                                                                          | half-life, s; λ decay constant, s⁻¹                                                                                                                                                | A-Level | DfE-A3.44.2.3 "idea of half-life"                                                 |
| 68  | ΔE = Δm c²                                                                                    | ΔE energy change, J; Δm mass difference, kg; c speed of light, m s⁻¹                                                                                                               | A-Level | DfE-A3.44.3.3; line 8 applied to a mass difference                                |
| 69  | F = Gm₁m₂/r² (gravitational force between point masses)                                       | F force, N; G gravitational constant, N m² kg⁻²; m₁, m₂ masses, kg; r separation of centres, m                                                                                     | A-Level | DfE-A3.45.1.2 "gravitational force and inverse square field"                      |
| 70  | g = F/m (gravitational field strength)                                                        | g field strength, N kg⁻¹; F force on mass m, N                                                                                                                                     | A-Level | DfE-A3.45.1.1 "force fields: concept and definition"                              |
| 71  | g = GM/r², for a point mass, or outside a spherical mass                                      | M mass producing the field, kg; r distance from its centre, m                                                                                                                      | A-Level | DfE-A3.45.1.2                                                                     |
| 72  | V = −GM/r (gravitational potential)                                                           | V potential, J kg⁻¹; zero at infinity                                                                                                                                              | A-Level | DfE-A3.45.1.4 "electric and gravitational potential"                              |
| 73  | F = Q₁Q₂/(4πε₀r²) (force between point charges in a vacuum). Gives the magnitude of the force | F magnitude of the force, N; Q₁, Q₂ charges, C; ε₀ permittivity of free space, F m⁻¹; r separation, m                                                                              | A-Level | DfE-A3.45.1.3 "electric force and field for point (or spherical) charges"         |
| 74  | E = F/Q (electric field strength)                                                             | E field strength, N C⁻¹ (the same as V m⁻¹); F force on a small positive test charge Q, N                                                                                          | A-Level | DfE-A3.45.1.1                                                                     |
| 75  | E = Q/(4πε₀r²): magnitude of the field of a point charge in a vacuum                          | Q charge producing the field, C; r distance from it, m                                                                                                                             | A-Level | DfE-A3.45.1.3                                                                     |
| 76  | V = Q/(4πε₀r) (electric potential of a point charge)                                          | V potential, V; zero at infinity; V takes the sign of Q                                                                                                                            | A-Level | DfE-A3.45.1.4                                                                     |
| 77  | E = V/d. Uniform field only, for example between parallel plates                              | E field strength, V m⁻¹; V potential difference between the plates, V; d their separation, m                                                                                       | A-Level | DfE-A3.45.1.5 "uniform electric field"                                            |
| 78  | Change in potential energy = mΔV (gravitational) or QΔV (electric)                            | energy, J; ΔV change in potential, J kg⁻¹ or V                                                                                                                                     | A-Level | DfE-A3.45.1.4 "changes in potential energy"                                       |
| 79  | F = BQv (charge moving at right angles to a uniform field)                                    | F force, N; B magnetic flux density, T; Q charge, C; v speed, m s⁻¹. In general F = BQv sin θ, θ the angle between the velocity and the field                                      | A-Level | DfE-A3.45.2.1 "force on a moving charge in a uniform field"                       |

Also for Part D, the two definitions under "flux and electromagnetic induction: concept and
definition" (DfE-A3.45.3.1): magnetic flux = BA for a field at right angles to area A (weber,
Wb), and flux linkage = N × flux for a coil of N turns. They are not numbered because line 9
already carries the DfE's own statement; say if they should be.

## Part E: A-Level-only flags for a person's check

The DfE prints A-Level-only content in **bold**; AS content is in normal type. These 57 topic-map
leaves were read as bold (or part bold) from the PDF's font data. Every other leaf (78) was
read as AS. Please check against the page: is each line below bold in the DfE document? Answer
by number ("F1 to F57 yes", or name the wrong ones). F31 to F52 are not bold: they are A-Level
only because DfE paragraph 4 says AS includes only Appendix 5a of the practical requirements.

| #   | Reference      | Our title                                                  | Read as           | DfE page |
| --- | -------------- | ---------------------------------------------------------- | ----------------- | -------- |
| F1  | DfE-A3.39.5.1  | Radians and angular velocity                               | A-Level only      | 13       |
| F2  | DfE-A3.39.5.2  | Force and acceleration in circular motion                  | A-Level only      | 13       |
| F3  | DfE-A3.39.6.1  | Describing simple harmonic motion                          | A-Level only      | 13       |
| F4  | DfE-A3.39.6.2  | Simple harmonic motion equations                           | A-Level only      | 13       |
| F5  | DfE-A3.41.5.1  | Defining capacitance                                       | A-Level only      | 14       |
| F6  | DfE-A3.41.5.2  | Energy stored by a capacitor                               | A-Level only      | 14       |
| F7  | DfE-A3.41.5.3  | Capacitor charge and discharge curves                      | A-Level only      | 14       |
| F8  | DfE-A3.43.1.1  | Ideal gases and pV = NkT                                   | A-Level only      | 14       |
| F9  | DfE-A3.43.1.2  | Absolute zero of temperature                               | A-Level only      | 14       |
| F10 | DfE-A3.43.1.3  | Temperature and average molecular kinetic energy           | A-Level only      | 14       |
| F11 | DfE-A3.43.2.1  | What internal energy is                                    | A-Level only      | 14       |
| F12 | DfE-A3.43.2.2  | Energy needed for a temperature change                     | A-Level only      | 14       |
| F13 | DfE-A3.44.2.1  | Nature, penetration and range of radioactive emissions     | A-Level only      | 14       |
| F14 | DfE-A3.44.2.2  | Evidence for the nucleus                                   | A-Level only      | 15       |
| F15 | DfE-A3.44.2.3  | Activity and half-life                                     | A-Level only      | 15       |
| F16 | DfE-A3.44.2.4  | Exponential decay from a constant decay probability        | A-Level only      | 15       |
| F17 | DfE-A3.44.2.5  | Nuclear changes in radioactive decay                       | A-Level only      | 15       |
| F18 | DfE-A3.44.3.1  | Fission and fusion                                         | A-Level only      | 15       |
| F19 | DfE-A3.44.3.2  | E = mc² in nuclear processes                               | A-Level only      | 15       |
| F20 | DfE-A3.44.3.3  | Mass difference and energy change calculations             | A-Level only      | 15       |
| F21 | DfE-A3.45.1.1  | What a force field is                                      | A-Level only      | 15       |
| F22 | DfE-A3.45.1.2  | Gravitational force and inverse square fields              | A-Level only      | 15       |
| F23 | DfE-A3.45.1.3  | Electric force and field of point charges                  | A-Level only      | 15       |
| F24 | DfE-A3.45.1.4  | Potential and potential energy in fields                   | A-Level only      | 15       |
| F25 | DfE-A3.45.1.5  | Uniform electric fields                                    | A-Level only      | 15       |
| F26 | DfE-A3.45.1.6  | Comparing electric and gravitational fields                | A-Level only      | 15       |
| F27 | DfE-A3.45.2.1  | Force on a wire and on a moving charge in a magnetic field | A-Level only      | 15       |
| F28 | DfE-A3.45.3.1  | Flux and electromagnetic induction: the ideas              | A-Level only      | 15       |
| F29 | DfE-A3.45.3.2  | The laws of Faraday and Lenz                               | A-Level only      | 15       |
| F30 | DfE-A3.45.3.3  | Induced emf and rate of change of flux linkage             | A-Level only      | 15       |
| F31 | DfE-A5b.1      | Investigative approaches in practical work                 | A-Level only      | 20       |
| F32 | DfE-A5b.2      | Using equipment safely and correctly                       | A-Level only      | 20       |
| F33 | DfE-A5b.3      | Following written instructions                             | A-Level only      | 20       |
| F34 | DfE-A5b.4      | Making and recording observations                          | A-Level only      | 20       |
| F35 | DfE-A5b.5      | Keeping records of experiments                             | A-Level only      | 20       |
| F36 | DfE-A5b.6      | Presenting information scientifically                      | A-Level only      | 20       |
| F37 | DfE-A5b.7      | Software and tools for data, research and reports          | A-Level only      | 20       |
| F38 | DfE-A5b.8      | Research skills, online and offline                        | A-Level only      | 20       |
| F39 | DfE-A5b.9      | Citing sources                                             | A-Level only      | 20       |
| F40 | DfE-A5b.10     | Using a wide range of instruments and techniques           | A-Level only      | 20       |
| F41 | DfE-A5c.1      | Analogue apparatus and reading between scale markings      | A-Level only      | 23       |
| F42 | DfE-A5c.2      | Digital instruments, including multimeters                 | A-Level only      | 23       |
| F43 | DfE-A5c.3      | Methods that make measurements more accurate               | A-Level only      | 23       |
| F44 | DfE-A5c.4      | Timing with a stopwatch or light gates                     | A-Level only      | 23       |
| F45 | DfE-A5c.5      | Calipers and micrometers for small distances               | A-Level only      | 23       |
| F46 | DfE-A5c.6      | Building circuits from circuit diagrams                    | A-Level only      | 23       |
| F47 | DfE-A5c.7      | Designing, building and checking circuits                  | A-Level only      | 23       |
| F48 | DfE-A5c.8      | Signal generator and oscilloscope                          | A-Level only      | 23       |
| F49 | DfE-A5c.9      | Generating and measuring waves                             | A-Level only      | 23       |
| F50 | DfE-A5c.10     | Investigating light with a laser or light source           | A-Level only      | 23       |
| F51 | DfE-A5c.11     | Computer modelling, data loggers and data software         | A-Level only      | 23       |
| F52 | DfE-A5c.12     | Ionising radiation and detectors                           | A-Level only      | 23       |
| F53 | DfE-A6c.C.0.5  | Powers, exponentials and logarithms on a calculator        | Part A-Level only | 33       |
| F54 | DfE-A6c.C.2.5  | Logarithms for quantities over many orders of magnitude    | A-Level only      | 35       |
| F55 | DfE-A6c.C.3.10 | Reading logarithmic plots                                  | A-Level only      | 36       |
| F56 | DfE-A6c.C.3.11 | Testing exponential and power laws with log plots          | A-Level only      | 36       |
| F57 | DfE-A6c.C.3.12 | Sketching standard graph shapes                            | Part A-Level only | 36       |

## Rulings (lead, 2026-12-09)

- **Part A** is the quote route. **Part B** rests on the DfE GCSE equation list (stating
  citation) with the A-level document's "build on" paragraph (scope citation). **Part D** is
  the definition route: the DfE bullet beside each line shows the topic is required, and the
  owner approves each line.
- **Constants:** the exact BIPM value is kept, and questions state the three-figure value in
  their text; the owner approves both. For G, the permittivity of free space, the particle
  masses and the molar gas constant, a question states the value in its text for now. NIST is
  deferred: nothing from NIST is used, and its terms page was not read (this session's network
  blocks `www.nist.gov`; not worked around).
- **Flags:** provisional until a person has checked Part E.
- **Symbols:** this list uses common ones (s for displacement, ΔL for extension, ε for emf). The
  board's own choices have not been read.

## Parked: not clearly named by the DfE

Not numbered and **not for sign-off**. These go a little past what a DfE bullet names. They can
come back if a person supplies the board's wording or the lead rules otherwise.

| Equation                                            | Symbols and SI units                                                                           | Level   | Nearest DfE bullet                                                                                    |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------- |
| F = Δp/Δt, so FΔt = Δp (impulse)                    | F resultant force, N; Δp change in momentum, kg m s⁻¹; Δt time, s                              | AS      | DfE-A3.39.4.1; the DfE prints only the proportionality (line 14)                                      |
| Q = Q₀(1 − e^(−t/RC)) (charging through a resistor) | Q₀ final charge, C                                                                             | A-Level | DfE-A3.41.5.3 "charge and discharge curves"                                                           |
| hf = φ + E_k(max) (photoelectric effect)            | φ work function, J; E_k(max) maximum kinetic energy of an emitted electron, J                  | AS      | DfE-A3.44.1.2 "evidence supporting the photon model" (the DfE does not name the photoelectric effect) |
| Fringe spacing w = λD/s (two slits)                 | w fringe spacing, m; λ wavelength, m; D distance from slits to screen, m; s slit separation, m | AS      | DfE-A3.42.2 and C.4.6 "calculate fringe separations in interference patterns"                         |
| Phase difference = 2π × path difference ÷ λ         | phase difference, rad; path difference and λ, m                                                | AS      | DfE-A3.42.2 "path difference, phase and coherence"                                                    |
