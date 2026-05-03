# BB84 Quantum Key Distribution Simulator 🔐⚛️

![HTML5](https://img.shields.io/badge/HTML5-Structure-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-Responsive-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?logo=javascript&logoColor=black)
![Chart.js](https://img.shields.io/badge/Chart.js-Analytics-FF6384?logo=chartdotjs&logoColor=white)
![MIT License](https://img.shields.io/badge/License-MIT-green.svg)

An interactive, browser-based educational simulator for the **BB84 Quantum Key Distribution (QKD)** protocol. Explore how Alice and Bob establish a shared secret key over a quantum channel, and how Eve (an eavesdropper) introduces detectable disturbance.

---

## Table of Contents

1. [Features](#features)
2. [Technologies Used](#technologies-used)
3. [Project Structure](#project-structure)
4. [Getting Started](#getting-started)
5. [Deploying to Vercel](#deploying-to-vercel)
6. [How to Use](#how-to-use)
7. [BB84 Protocol Overview](#bb84-protocol-overview)
8. [Security Analysis](#security-analysis)
9. [Theory](#theory)
10. [Export and Sharing](#export-and-sharing)
11. [Future Enhancements](#future-enhancements)
12. [Contributing](#contributing)
13. [FAQ](#faq)
14. [Troubleshooting](#troubleshooting)
15. [License](#license)
16. [Credits and References](#credits-and-references)

---

## Features

- **Automatic simulation** with adjustable speed control
- **Step-by-step manual mode** for detailed walkthroughs
- **Optional Eve interception** (single or multiple eavesdroppers)
- **Noisy channel** and custom error-rate simulation
- **Photon transmission canvas** animation
- **Live data tables** for Alice's bits/bases, Bob's measurements, basis comparison, and sifted key
- **Error-rate threshold detection** (≥ 11% flags likely eavesdropping)
- **Comparison mode**: side-by-side metrics with and without Eve
- **Classical vs quantum security** insight panel
- **Statistics dashboard** powered by Chart.js (success rate, error distribution, basis matching)
- **Local storage persistence** (last run and simulation history)
- **Export** results as JSON, CSV, or PDF report
- **Share results** via URL parameters
- **Screenshot capture** of the full simulator view
- **Interactive tutorial**, mini quiz, and glossary of quantum terms
- Responsive UI with accessibility-oriented controls

---

## Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 (semantic) | Page structure and accessibility |
| CSS3 (Grid, Flexbox, animations) | Layout, responsive design, visual effects |
| Vanilla JavaScript ES6+ | Simulation logic, class-based architecture |
| [Chart.js 4](https://www.chartjs.org/) | Statistics dashboard charts |
| [jsPDF 2](https://github.com/parallax/jsPDF) | PDF report generation |
| [html2canvas 1](https://html2canvas.hertzen.com/) | Screenshot capture |
| [Font Awesome 6](https://fontawesome.com/) | UI icons |

---

## Project Structure

```text
BB84-Simulator/          ← repository root
├── vercel.json          ← Vercel rewrite rules
├── README.md            ← this file
└── BB84-Simulator/      ← application source
    ├── index.html       ← single-page application shell
    ├── styles.css       ← all styles
    ├── bb84.js          ← simulation engine and UI logic
    └── README.md        ← in-depth technical readme
```

---

## Getting Started

### Prerequisites

A modern web browser and a local HTTP server (required because the app loads scripts from CDN).

### Run Locally

```bash
# Clone the repository
git clone https://github.com/imagine1phoenix/BB84-Simulator.git
cd BB84-Simulator

# Option A — Python (no install required)
python3 -m http.server 8080

# Option B — Node.js
npx serve .
```

Then open **http://localhost:8080** in your browser.

---

## Deploying to Vercel

A root-level `vercel.json` is included so the domain root (`/`) serves the simulator correctly.

### Via Vercel Dashboard

1. Push this repository to GitHub.
2. Import it in the [Vercel Dashboard](https://vercel.com/new).
3. Keep **Root Directory** as the repository root (default).
4. Set **Framework Preset** to **Other**.
5. Leave **Build Command** and **Output Directory** empty.
6. Click **Deploy**.

### Via Vercel CLI

```bash
# from the repository root (where vercel.json lives)
vercel        # preview deployment
vercel --prod # production deployment
```

---

## How to Use

1. Set **Number of Bits** (8–32).
2. Toggle **Enable Eve** to simulate an eavesdropper.
3. Adjust **Simulation Speed** with the slider.
4. Optionally expand **Advanced Settings** to configure:
   - Polarization scheme (Standard, H/V-D/A, Circular)
   - Custom error rate
   - Number of Eves (1–5)
   - Noisy channel percentage
   - Comparison mode
5. Click **Start Simulation** for an automatic run, or **Step-by-Step** for manual progression.
6. Observe the photon animation, live tables, key generation, and security status.
7. Use the **Export Features** panel to save or share results.

---

## BB84 Protocol Overview

| Step | Actor | Action |
|---|---|---|
| 1 | Alice | Generates random bits |
| 2 | Alice | Chooses random bases (`+` or `×`) |
| 3 | Alice | Encodes each bit as a qubit state |
| 4 | Bob | Independently chooses random bases |
| 5 | Bob | Measures incoming qubits |
| 6 | Alice & Bob | Compare bases publicly (classical channel) |
| 7 | Alice & Bob | Keep only bits where bases matched (sifted key) |
| 8 | Alice & Bob | Sample part of the key to estimate error rate |
| 9 | Both | If error rate is too high, suspect eavesdropping |

---

## Security Analysis

- **Detection threshold**: 11% error rate
- Exceeding the threshold marks the key as **compromised**
- Eve's interception induces random bit flips and basis-mismatch disturbances
- Channel noise and custom error settings can independently raise the error rate

### Why BB84 is Powerful

- Eavesdropping is **physically detectable** — any measurement disturbs qubit states
- Security is grounded in quantum mechanical measurement, not computational hardness alone

---

## Theory

BB84 uses two non-orthogonal bases for encoding:

- **Rectilinear** basis: { |0⟩, |1⟩ }
- **Diagonal** basis: { |+⟩, |−⟩ }

The diagonal states are superpositions of the rectilinear states:

```
|+⟩ = (|0⟩ + |1⟩) / √2
|−⟩ = (|0⟩ − |1⟩) / √2
```

Because measuring in the wrong basis yields a random result with 50% probability, Eve cannot intercept and re-transmit qubits without introducing statistically detectable errors.

---

## Export and Sharing

| Action | Output |
|---|---|
| Export JSON | Structured simulation data |
| Export CSV | Tabular data for spreadsheet use |
| Download PDF Report | Formatted printable report |
| Screenshot | PNG image of the current view |
| Share via URL | Encoded URL with simulation parameters |

---

## Future Enhancements

- Privacy amplification module
- Error correction phase simulation
- Quantum channel loss model
- Real-time multi-user session mode
- WebSocket-backed collaborative classroom mode
- Additional QKD protocols (E91, B92)

---

## Contributing

Contributions are welcome!

1. Fork the repository.
2. Create a feature branch (`git checkout -b feature/my-feature`).
3. Keep commits focused and well-described.
4. Test the simulation manually in the browser.
5. Open a Pull Request with:
   - A summary of your changes
   - Screenshots (if UI changes are involved)
   - Test notes

---

## FAQ

**Q: Why do Alice and Bob discard many bits?**
They only keep positions where both chose the same basis.

**Q: Why can error appear even without Eve?**
Random basis mismatch and optional noise or custom error settings can introduce disagreement.

**Q: Is this production-grade cryptography?**
No. This is an educational simulator — not a secure cryptographic implementation.

**Q: Why is my final key short?**
Low basis-match count is statistically expected when simulating a small number of bits.

**Q: What does comparison mode do?**
It runs side-by-side metrics for Eve-enabled and Eve-disabled conditions so you can quantify the impact of interception.

---

## Troubleshooting

| Issue | Possible Cause | Fix |
|---|---|---|
| Charts not rendering | CDN blocked or offline | Check your internet connection, or host libraries locally |
| PDF export fails | jsPDF not loaded | Verify script include order in `index.html` |
| Screenshot button does nothing | html2canvas blocked | Open browser console and retry in a non-restricted context |
| Buttons appear unresponsive | Invalid bit count | Use a value in the range 8–32 |
| Simulation stops unexpectedly | Stop clicked or runtime error | Check the toast notification and browser console logs |

---

## License

This project is licensed under the **MIT License**.

```
MIT License

Copyright (c) 2026

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## Credits and References

### Credits

- **Charles Bennett & Gilles Brassard** — inventors of the BB84 protocol (1984)
- Open-source maintainers of Chart.js, jsPDF, html2canvas, and Font Awesome

### References

- Bennett, C. H. & Brassard, G. (1984): *Quantum Cryptography: Public Key Distribution and Coin Tossing*
- NIST Post-Quantum Cryptography: https://www.nist.gov/pqcrypto
- Wikipedia — Quantum key distribution: https://en.wikipedia.org/wiki/Quantum_key_distribution
