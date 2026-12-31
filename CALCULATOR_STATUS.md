# CalcFusion Pro — Calculator Status Report

All calculation engines live inside `src/calculators/` with zero React/DOM dependencies and are verified by automated Vitest unit tests.

## Basic Calculators (`src/calculators/basic/`)
| Calculator | Status | Formula / Method | Tests |
| --- | --- | --- | --- |
| General Calculator | COMPLETE | Safe recursive-descent parser (PEMDAS, implicit mul, `%`, zero `eval()`) | Passed |
| Percentage Calculator | COMPLETE | `(p/100)×Y`, `(X/Y)×100`, `((to-from)/\|from\|)×100` | Passed |
| Ratio Calculator | COMPLETE | GCD scaling `A:B`, proportion `D = (B×C)/A` | Passed |
| Average Calculator | COMPLETE | Arithmetic mean `Σx/n`, sum, min, max, range | Passed |
| Fraction Calculator | COMPLETE | Exact integer arithmetic + GCD reduction + mixed form | Passed |
| Square Calculator | COMPLETE | `x²`, `√x`, `2x`, `1/x` | Passed |
| Cube Calculator | COMPLETE | `x³`, `∛x`, `6x²` | Passed |

## Scientific Calculator (`src/calculators/scientific/`)
| Calculator | Status | Formula / Method | Tests |
| --- | --- | --- | --- |
| Scientific Expression Engine | COMPLETE | Safe parser: `sin/cos/tan`, `asin/acos/atan`, `log/ln`, `sqrt/cbrt`, `^` (right-assoc), `n!`, `π`, `e`, DEG/RAD/GRAD, SCI notation | Passed |

## Finance & Investment (`src/calculators/finance/`)
| Calculator | Status | Formula / Method | Tests |
| --- | --- | --- | --- |
| Loan / EMI | COMPLETE | `P·r·(1+r)^n / ((1+r)^n − 1)` (0% safe) | Passed |
| SIP | COMPLETE | `M·[((1+i)^n − 1)/i]·(1+i)` | Passed |
| Step-up SIP | COMPLETE | Monthly compounded loop with annual step-up % | Passed |
| FD / Compound Interest | COMPLETE | `P·(1 + r/n)^(n·t)` | Passed |
| RD | COMPLETE | Quarterly-compounded recurring deposit sum | Passed |
| Simple Interest | COMPLETE | `I = P·R·T / 100` | Passed |
| Retirement | COMPLETE | Future value of savings + monthly contributions | Passed |
| Inflation | COMPLETE | `PV·(1+i)^t` & real purchasing power `PV/(1+i)^t` | Passed |
| Investment Return (CAGR) | COMPLETE | `(Final/Initial)^(1/t) − 1` | Passed |

## Tax & Business (`src/calculators/tax/`)
| Calculator | Status | Formula / Method | Tests |
| --- | --- | --- | --- |
| GST (Add / Remove) | COMPLETE | Exclusive & inclusive GST with CGST (50%), SGST (50%), IGST (100%) | Passed |
| VAT | COMPLETE | Exclusive & inclusive VAT | Passed |
| Discount | COMPLETE | `Savings = P×d/100`, `Final = P − Savings` | Passed |
| Profit & Loss | COMPLETE | `SP − CP`, % on CP, margin % on SP | Passed |

## Unit Converters (`src/calculators/converters/`)
| Category | Status | Formula / Method | Tests |
| --- | --- | --- | --- |
| Length, Area, Volume, Weight, Speed, Time, Pressure, Power, Energy, Data Storage, Angle, Density | COMPLETE | SI/base multiplier ratios with swap | Passed |
| Temperature | COMPLETE | Exact affine conversion across °C, °F, K | Passed |

## Science & Engineering (`src/calculators/science/`)
| Calculator | Status | Formula / Method | Tests |
| --- | --- | --- | --- |
| Speed, Distance, Time | COMPLETE | `v=d/t`, `d=v·t`, `t=d/v` | Passed |
| Force, Work, Power, Kinetic Energy | COMPLETE | `F=m·a`, `W=F·d`, `P=W/t`, `KE=½mv²` | Passed |
| Density, Pressure | COMPLETE | `ρ=m/V`, `P=F/A` | Passed |
| Ohm's Law (V, I, R) | COMPLETE | `V=I·R`, `I=V/R`, `R=V/I` | Passed |

## Mathematics (`src/calculators/mathematics/`)
| Calculator | Status | Formula / Method | Tests |
| --- | --- | --- | --- |
| Matrix Add, Sub, Mul, Transpose | COMPLETE | Dynamic dimension validation | Passed |
| Matrix Determinant, Adjoint, Inverse | COMPLETE | Recursive cofactor expansion; singular guard | Passed |
| Linear Equation | COMPLETE | `x = (c − b)/a` | Passed |
| Quadratic Equation | COMPLETE | Quadratic formula (real & complex roots) | Passed |
| Statistics | COMPLETE | Mean, median, mode, pop/sample variance & std dev | Passed |

## Health & Lifestyle (`src/calculators/health/`)
| Calculator | Status | Formula / Method | Tests |
| --- | --- | --- | --- |
| BMI | COMPLETE | `weight / height²` (metric/imperial) | Passed |
| BMR | COMPLETE | Mifflin-St Jeor equation | Passed |
| Daily Calories | COMPLETE | `BMR × activity multiplier` | Passed |
| Ideal Weight | COMPLETE | Devine formula + BMI 18.5–24.9 range | Passed |
| Body Fat Estimator | COMPLETE | US Navy circumference formula | Passed |

## Daily Tools (`src/calculators/daily/`)
| Calculator | Status | Formula / Method | Tests |
| --- | --- | --- | --- |
| Age | COMPLETE | Calendar year/month/day diff + total days | Passed |
| Date Difference | COMPLETE | Exact days, weeks + days, hours | Passed |
| Time Add/Sub | COMPLETE | Hours & minutes arithmetic | Passed |
| Fuel Cost & Mileage | COMPLETE | `d/mileage × price`, `d/L`, `L/100km` | Passed |
| Electricity Bill | COMPLETE | `(W × hrs / 1000) × days × rate` | Passed |
| % Increase/Decrease | COMPLETE | Shared `percentChange` engine | Passed |
| Number System Converter | COMPLETE | Exact integer BIN/OCT/DEC/HEX validation | Passed |

## Currency Converter (`src/calculators/currency/`)
| Calculator | Status | Formula / Method | Tests |
| --- | --- | --- | --- |
| Live FX Converter (16 currencies incl. INR, USD, EUR, GBP, JPY, AED, BDT) | COMPLETE | Live `open.er-api.com` API + explicit Live/Cached/Error status & timestamp | Passed |
