# BB84 Quantum Key Distribution Simulator 🔐⚛️

![HTML5](https://img.shields.io/badge/HTML5-Structure-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-Responsive-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?logo=javascript&logoColor=black)
![Chart.js](https://img.shields.io/badge/Chart.js-Analytics-FF6384?logo=chartdotjs&logoColor=white)
![MIT License](https://img.shields.io/badge/License-MIT-green.svg)

An interactive educational simulator for the BB84 Quantum Key Distribution (QKD) protocol.

This project demonstrates how **Alice** and **Bob** can establish a shared secret key over a quantum channel, and how **Eve** (an eavesdropper) introduces detectable disturbance.

## 1) Project Title and Description 📌

### BB84 Quantum Key Distribution Simulator

The simulator provides:
- Step-wise BB84 walkthrough
- Photon transmission visualization on canvas
- Live data tables for bits, bases, and sifted keys
- Security and error-rate analysis
- Statistics dashboard and export tools
- Educational tutorial + quiz + glossary

## 2) Features List ✨

- Automatic simulation mode with speed control
- Manual step-by-step mode
- Optional Eve interception
- Multiple Eve support (advanced setting)
- Noisy channel and custom error-rate simulation
- Basis comparison and key sifting view
- Error-rate threshold-based eavesdropper detection
- Comparison mode: with Eve vs without Eve
- Classical vs quantum security insight panel
- Local storage persistence (last run + history)
- Export as JSON, CSV, PDF
- Share results using URL parameters
- Screenshot capture
- Responsive UI with accessibility-oriented controls

## 3) Technologies Used 🧰

- HTML5 semantic structure
- CSS3 (Grid, Flexbox, animations, responsive design)
- Vanilla JavaScript (ES6+ classes and async flow)
- [Chart.js](https://www.chartjs.org/) for statistics dashboard
- [jsPDF](https://github.com/parallax/jsPDF) for PDF reports
- [html2canvas](https://html2canvas.hertzen.com/) for screenshots
- [Font Awesome](https://fontawesome.com/) for icons

## 4) Installation Instructions (Local Setup) 🛠️

1. Clone or download this repository.
2. Open the project folder in VS Code (or any editor).
3. Start a local HTTP server in the project root.

```bash
# Option A: Python
python3 -m http.server 8080

# Option B: Node (if serve is installed)
npx serve .
```

4. Open in browser:

```text
http://localhost:8080
```

## 4.1) Deploy to Vercel

This workspace keeps the simulator in a subfolder. A root-level `vercel.json` is included so the deployed domain root (`/`) serves this app correctly.

### Deploy from Vercel Dashboard

1. Push this workspace to GitHub.
2. Import the repository in Vercel.
3. Keep **Root Directory** as repository root (default).
4. Use **Framework Preset: Other**.
5. Leave **Build Command** and **Output Directory** empty.
6. Deploy.

### Deploy with Vercel CLI

From the workspace root (the folder that contains `vercel.json`):

```bash
vercel
vercel --prod
```

### Optional Alternative

If you prefer, you can set **Root Directory** to `BB84-Simulator` in Vercel and deploy the simulator folder directly.

## 5) How to Use (Step-by-Step) 🚀

1. Set **Number of Bits** (8 to 32).
2. Toggle **Enable Eve** if you want to simulate interception.
3. Adjust **Simulation Speed**.
4. Optionally open **Advanced Settings**:
- polarization scheme
- custom error rate
- multiple eves
- noisy channel
- comparison mode
5. Click **Start Simulation** for automatic run.
6. Or click **Step-by-Step** repeatedly for manual progression.
7. Observe:
- photon animation
- table updates
- key generation
- security status
8. Use **Export Features** to save/share outputs.

## 6) BB84 Protocol Explanation (Simplified) 🧠

1. Alice generates random bits.
2. Alice chooses random bases (`+` or `×`).
3. Alice encodes each bit into a qubit state.
4. Bob independently chooses random bases.
5. Bob measures incoming qubits.
6. Alice and Bob compare only bases publicly.
7. They keep bits where bases matched (sifted key).
8. They sample part of the key to estimate error rate.
9. If error is too high, they suspect eavesdropping.

## 7) Project Structure 🗂️

```text
AP-BB8/
├── vercel.json
└── BB84-Simulator/
  ├── index.html
  ├── styles.css
  ├── bb84.js
  └── README.md
```

## 8) Screenshots Placeholder 🖼️

Add screenshots here after running the app:

- `screenshots/home.png`
- `screenshots/simulation-running.png`
- `screenshots/results-dashboard.png`
- `screenshots/comparison-mode.png`

## 9) Theory Behind BB84 📚

The BB84 protocol uses two non-orthogonal bases for encoding:

- Rectilinear basis: $\{|0\rangle, |1\rangle\}$
- Diagonal basis: $\{|+\rangle, |-\rangle\}$

Diagonal states can be represented as:

$$
|+\rangle = \frac{|0\rangle + |1\rangle}{\sqrt{2}}, \quad
|-\rangle = \frac{|0\rangle - |1\rangle}{\sqrt{2}}
$$

Because non-matching basis measurement is probabilistic, Eve cannot measure qubits without introducing disturbance in expectation.

## 10) Security Analysis 🛡️

- Simulator threshold: **11%** error rate
- If sampled error rate exceeds threshold, key is marked compromised
- Eve interception induces additional random flips and basis mismatch disturbances
- Channel noise and custom error settings can also increase error rate

### Why BB84 is powerful

- Interception is physically detectable
- Security is based on quantum measurement properties
- Not dependent on computational hardness assumptions alone

## 11) Future Enhancements 🔭

- Privacy amplification module
- Error correction phase simulation
- Quantum channel loss model
- Real-time multi-user session mode
- WebSocket-backed collaborative classroom mode
- Additional QKD protocols (E91, B92)

## 12) Contributing Guidelines 🤝

Contributions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Keep commits focused and documented.
4. Run and test simulation manually.
5. Submit a Pull Request with:
- summary of changes
- screenshots (if UI changes)
- test notes

## 13) License (MIT) 📄

This project is licensed under the MIT License.

```text
MIT License

Copyright (c) 2026

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions...
```

## 14) Credits and References 🙏

### Credits

- Quantum cryptography pioneers: Charles Bennett and Gilles Brassard
- Open-source maintainers of Chart.js, jsPDF, html2canvas, Font Awesome

### References

- Bennett, C. H. & Brassard, G. (1984): *Quantum Cryptography: Public Key Distribution and Coin Tossing*
- NIST PQC overview: https://www.nist.gov/pqcrypto
- Quantum cryptography primer: https://en.wikipedia.org/wiki/Quantum_key_distribution

## 15) FAQ ❓

### Q1: Why do Alice and Bob discard many bits?
They keep only positions where their bases matched.

### Q2: Why can error appear even without Eve?
Random basis mismatch and optional noise/custom error settings can introduce disagreement.

### Q3: Is this production-grade cryptography?
No. It is an educational simulator, not a secure cryptographic implementation.

### Q4: Why is my final key short?
Short keys happen when basis match count is low (statistically expected for small bit counts).

### Q5: What does comparison mode do?
It runs side-by-side metrics for Eve-enabled and Eve-disabled conditions.

## 16) Troubleshooting 🧯

| Issue | Possible Cause | Fix |
|---|---|---|
| Charts not rendering | CDN blocked/offline | Check internet connection or host libraries locally |
| PDF export fails | jsPDF not loaded | Verify script include order in HTML |
| Screenshot button does nothing | html2canvas blocked | Open browser console and retry in non-restricted context |
| Buttons appear unresponsive | Invalid bit count | Use value in range 8 to 32 |
| Simulation stops unexpectedly | Manual stop clicked or runtime error | Check toast notification and console logs |

## Feature Comparison Table

| Capability | Basic Run | Advanced Mode |
|---|---|---|
| Eve simulation | Yes | Yes (multiple Eves) |
| Channel noise | No | Yes |
| Statistics dashboard | Yes | Yes |
| Export JSON/CSV/PDF | Yes | Yes |
| Share URL | Yes | Yes |
| Educational tutorial | Yes | Yes |

## Quick Example Output

```json
{
  "results": {
    "key": [1, 0, 1, 1],
    "errorRate": 0.08,
    "secure": true
  }
}
```

## Notes

- This simulator is intended for teaching, demos, and conceptual exploration.
- For real secure systems, use audited cryptographic implementations and formal security practices.
