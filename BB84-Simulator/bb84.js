"use strict";

const RECTILINEAR_BASIS = "+";
const DIAGONAL_BASIS = "×";
const EAVESDROP_THRESHOLD = 0.11;
const SAMPLE_SIZE_PERCENT = 0.5;
const ANIMATION_SPEED = 1000;

const STORAGE_KEYS = {
  LAST_RUN: "bb84-last-simulation",
  HISTORY: "bb84-simulation-history",
  TUTORIAL_SEEN: "bb84-tutorial-seen"
};

const PHOTON_STATES = {
  RECT_0: "|0⟩",
  RECT_1: "|1⟩",
  DIAG_0: "|+⟩",
  DIAG_1: "|-⟩"
};

const BASIS_DISPLAY = {
  standard: {
    [RECTILINEAR_BASIS]: "+",
    [DIAGONAL_BASIS]: "×"
  },
  hvda: {
    [RECTILINEAR_BASIS]: "H/V",
    [DIAGONAL_BASIS]: "D/A"
  },
  circular: {
    [RECTILINEAR_BASIS]: "R/L",
    [DIAGONAL_BASIS]: "D/A"
  }
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function formatBinary(array) {
  if (!Array.isArray(array) || array.length === 0) {
    return "";
  }
  return array.join("");
}

function generateTableHTML(data, rowRenderer) {
  if (!Array.isArray(data) || data.length === 0) {
    return "<tr><td colspan='4'>No data yet</td></tr>";
  }
  return data.map((entry, index) => rowRenderer(entry, index)).join("");
}

function highlightMatchedBases(index) {
  const rows = document.querySelectorAll(`[data-index='${index}']`);
  rows.forEach((row) => {
    row.classList.add("highlight");
    window.setTimeout(() => row.classList.remove("highlight"), 900);
  });
}

function showNotification(message, type = "info") {
  const container = document.getElementById("toastContainer");
  if (!container) {
    return;
  }
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  window.setTimeout(() => {
    toast.remove();
  }, 3200);
}

function downloadBlob(content, mimeType, filename) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

class BB84Protocol {
  constructor(numBits, hasEavesdropper, options = {}) {
    this.numBits = Number(numBits);
    this.hasEavesdropper = Boolean(hasEavesdropper);
    this.customErrorRate = Math.max(0, Math.min(0.5, Number(options.customErrorRate || 0)));
    this.eveCount = Math.max(1, Math.min(5, Number(options.eveCount || 1)));
    this.noiseLevel = Math.max(0, Math.min(0.3, Number(options.noiseLevel || 0)));
  }

  generateRandomBits(length) {
    return Array.from({ length }, () => (Math.random() < 0.5 ? 0 : 1));
  }

  generateRandomBases(length) {
    return Array.from({ length }, () => (Math.random() < 0.5 ? RECTILINEAR_BASIS : DIAGONAL_BASIS));
  }

  randomBasis() {
    return Math.random() < 0.5 ? RECTILINEAR_BASIS : DIAGONAL_BASIS;
  }

  encodeBit(bit, basis) {
    if (basis === RECTILINEAR_BASIS) {
      return bit === 0 ? PHOTON_STATES.RECT_0 : PHOTON_STATES.RECT_1;
    }
    return bit === 0 ? PHOTON_STATES.DIAG_0 : PHOTON_STATES.DIAG_1;
  }

  encodeQubits(bits, bases) {
    return bits.map((bit, index) => this.encodeBit(bit, bases[index]));
  }

  stateToBasisAndBit(state) {
    if (state === PHOTON_STATES.RECT_0) {
      return { basis: RECTILINEAR_BASIS, bit: 0 };
    }
    if (state === PHOTON_STATES.RECT_1) {
      return { basis: RECTILINEAR_BASIS, bit: 1 };
    }
    if (state === PHOTON_STATES.DIAG_0) {
      return { basis: DIAGONAL_BASIS, bit: 0 };
    }
    return { basis: DIAGONAL_BASIS, bit: 1 };
  }

  measureInBasis(state, measurementBasis) {
    const prepared = this.stateToBasisAndBit(state);
    if (prepared.basis === measurementBasis) {
      return prepared.bit;
    }
    return Math.random() < 0.5 ? 0 : 1;
  }

  maybeFlip(bit, chance) {
    return Math.random() < chance ? 1 - bit : bit;
  }

  measureQubits(qubits, aliceBases, bobBases, hasEve) {
    const bobMeasurements = [];
    const bobBits = [];
    const eveIntercepted = [];

    for (let i = 0; i < qubits.length; i += 1) {
      let transmittedState = qubits[i];
      const eveTrail = [];

      if (hasEve) {
        for (let eveIndex = 0; eveIndex < this.eveCount; eveIndex += 1) {
          const eveBasis = this.randomBasis();
          let eveBit = this.measureInBasis(transmittedState, eveBasis);

          // Eve introduces random disturbances with 30% chance.
          eveBit = this.maybeFlip(eveBit, 0.3);

          // Optional custom test error on top.
          eveBit = this.maybeFlip(eveBit, this.customErrorRate);

          transmittedState = this.encodeBit(eveBit, eveBasis);
          eveTrail.push({
            eve: eveIndex + 1,
            basis: eveBasis,
            bit: eveBit
          });
        }
      }

      let bobBit = this.measureInBasis(transmittedState, bobBases[i]);
      bobBit = this.maybeFlip(bobBit, this.noiseLevel);
      bobBit = this.maybeFlip(bobBit, this.customErrorRate);

      bobBits.push(bobBit);
      bobMeasurements.push(this.encodeBit(bobBit, bobBases[i]));
      eveIntercepted.push(eveTrail);
    }

    return {
      bobMeasurements,
      bobBits,
      eveIntercepted,
      aliceBases
    };
  }

  siftKey(aliceBits, aliceBases, bobBases, bobMeasurements) {
    const matchedIndices = [];
    const aliceKey = [];
    const bobKey = [];

    for (let i = 0; i < aliceBits.length; i += 1) {
      if (aliceBases[i] === bobBases[i]) {
        matchedIndices.push(i);
        aliceKey.push(aliceBits[i]);
        bobKey.push(bobMeasurements[i]);
      }
    }

    return {
      matchedIndices,
      aliceKey,
      bobKey,
      key: bobKey
    };
  }

  calculateErrorRate(aliceBits, bobBits, matchedIndices) {
    if (matchedIndices.length === 0) {
      return 0;
    }

    const sampleSize = Math.max(1, Math.floor(matchedIndices.length * SAMPLE_SIZE_PERCENT));
    const shuffled = [...matchedIndices].sort(() => Math.random() - 0.5);
    const sampled = shuffled.slice(0, sampleSize);

    let errors = 0;
    sampled.forEach((index) => {
      if (aliceBits[index] !== bobBits[index]) {
        errors += 1;
      }
    });

    return errors / sampleSize;
  }

  detectEavesdropper(errorRate) {
    return errorRate > EAVESDROP_THRESHOLD;
  }
}

class Visualizer {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) {
      throw new Error("Canvas element not found.");
    }
    this.context = this.canvas.getContext("2d");
    this.width = this.canvas.width;
    this.height = this.canvas.height;
    this.showEve = false;
    this.staticLayer = document.createElement("canvas");
    this.staticLayer.width = this.width;
    this.staticLayer.height = this.height;
    this.staticContext = this.staticLayer.getContext("2d");
    this.staticLayerDirty = true;
    this.positions = {
      alice: { x: 85, y: this.height / 2 },
      eve: { x: this.width / 2, y: this.height / 2 },
      bob: { x: this.width - 85, y: this.height / 2 }
    };
    this.clear();
  }

  drawNode(x, y, label, color, icon) {
    this.staticContext.save();
    this.staticContext.shadowColor = "rgba(0, 0, 0, 0.15)";
    this.staticContext.shadowBlur = 12;
    this.staticContext.fillStyle = color;
    this.staticContext.beginPath();
    this.staticContext.arc(x, y, 32, 0, Math.PI * 2);
    this.staticContext.fill();

    this.staticContext.shadowBlur = 0;
    this.staticContext.fillStyle = "#ffffff";
    this.staticContext.font = "700 14px Space Grotesk";
    this.staticContext.textAlign = "center";
    this.staticContext.fillText(icon, x, y - 4);
    this.staticContext.font = "600 12px Space Grotesk";
    this.staticContext.fillText(label, x, y + 16);
    this.staticContext.restore();
  }

  drawAlice(x, y) {
    this.drawNode(x, y, "Alice", "#2c3e50", "A");
  }

  drawBob(x, y) {
    this.drawNode(x, y, "Bob", "#3498db", "B");
  }

  drawEve(x, y) {
    this.drawNode(x, y, "Eve", "#e74c3c", "E");
  }

  drawWire(from, to) {
    const wireGradient = this.staticContext.createLinearGradient(from.x, from.y, to.x, to.y);
    wireGradient.addColorStop(0, "rgba(44, 62, 80, 0.45)");
    wireGradient.addColorStop(1, "rgba(52, 152, 219, 0.45)");

    this.staticContext.save();
    this.staticContext.strokeStyle = wireGradient;
    this.staticContext.lineWidth = 2.2;
    this.staticContext.setLineDash([10, 7]);
    this.staticContext.beginPath();
    this.staticContext.moveTo(from.x, from.y);
    this.staticContext.lineTo(to.x, to.y);
    this.staticContext.stroke();
    this.staticContext.restore();
  }

  drawPhoton(x, y, state, basis) {
    this.context.save();
    const glowColor = basis === RECTILINEAR_BASIS ? "#3498db" : "#27ae60";
    this.context.shadowColor = `${glowColor}bb`;
    this.context.shadowBlur = 16;
    this.context.fillStyle = glowColor;
    this.context.beginPath();
    this.context.arc(x, y, 15, 0, Math.PI * 2);
    this.context.fill();

    this.context.shadowBlur = 0;
    this.context.strokeStyle = "rgba(255, 255, 255, 0.7)";
    this.context.lineWidth = 1.2;
    this.context.beginPath();
    this.context.arc(x, y, 19, 0, Math.PI * 2);
    this.context.stroke();

    this.context.fillStyle = "#ffffff";
    this.context.font = "700 11px JetBrains Mono";
    this.context.textAlign = "center";
    this.context.fillText(state, x, y + 4);
    this.context.restore();
  }

  invalidateStaticLayer() {
    this.staticLayerDirty = true;
  }

  renderStaticLayer() {
    if (!this.staticLayerDirty) {
      return;
    }

    this.staticContext.clearRect(0, 0, this.width, this.height);

    const gradient = this.staticContext.createLinearGradient(0, 0, this.width, this.height);
    gradient.addColorStop(0, "#f8fbff");
    gradient.addColorStop(1, "#e9f3fb");
    this.staticContext.fillStyle = gradient;
    this.staticContext.fillRect(0, 0, this.width, this.height);

    this.staticContext.strokeStyle = "rgba(44, 62, 80, 0.08)";
    this.staticContext.lineWidth = 1;
    for (let x = 0; x < this.width; x += 40) {
      this.staticContext.beginPath();
      this.staticContext.moveTo(x, 0);
      this.staticContext.lineTo(x, this.height);
      this.staticContext.stroke();
    }

    const { alice, bob, eve } = this.positions;
    this.drawWire(alice, this.showEve ? eve : bob);
    if (this.showEve) {
      this.drawWire(eve, bob);
    }
    this.drawAlice(alice.x, alice.y);
    if (this.showEve) {
      this.drawEve(eve.x, eve.y);
    }
    this.drawBob(bob.x, bob.y);

    this.staticLayerDirty = false;
  }

  clear() {
    this.renderStaticLayer();
    this.context.clearRect(0, 0, this.width, this.height);
    this.context.drawImage(this.staticLayer, 0, 0);
  }

  animateTransmission(from, to, state, basis, duration = 700, callback) {
    return new Promise((resolve) => {
      const trail = [];
      const start = performance.now();

      const animate = (time) => {
        const elapsed = time - start;
        const progress = Math.min(1, elapsed / duration);
        const eased = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
        const x = from.x + (to.x - from.x) * eased;
        const y = from.y + (to.y - from.y) * eased;

        trail.push({ x, y });
        if (trail.length > 9) {
          trail.shift();
        }

        this.clear();
        if (trail.length > 1) {
          this.context.save();
          this.context.lineWidth = 2;
          this.context.strokeStyle = basis === RECTILINEAR_BASIS ? "rgba(52, 152, 219, 0.32)" : "rgba(39, 174, 96, 0.32)";
          this.context.beginPath();
          this.context.moveTo(trail[0].x, trail[0].y);
          for (let i = 1; i < trail.length; i += 1) {
            this.context.lineTo(trail[i].x, trail[i].y);
          }
          this.context.stroke();
          this.context.restore();
        }
        this.drawPhoton(x, y, state, basis);

        if (progress < 1) {
          requestAnimationFrame(animate);
          return;
        }

        if (typeof callback === "function") {
          callback();
        }
        resolve();
      };

      requestAnimationFrame(animate);
    });
  }
}

class SimulationController {
  constructor() {
    this.visualizer = new Visualizer("photonCanvas");
    this.currentStep = 0;
    this.mode = "idle";
    this.running = false;
    this.stopRequested = false;
    this.speed = ANIMATION_SPEED;
    this.protocol = null;
    this.charts = {
      success: null,
      error: null,
      basis: null
    };

    this.simulationData = this.createEmptyData();
    this.history = this.loadHistory();
    this.performanceStart = 0;
    this.tableCacheKey = "";
    this.resultCacheKey = "";

    this.steps = [
      { id: 0, description: "Alice generates random bits" },
      { id: 1, description: "Alice chooses random bases" },
      { id: 2, description: "Alice encodes qubits" },
      { id: 3, description: "Alice transmits photons" },
      { id: 4, description: "Eve intercepts and measures" },
      { id: 5, description: "Bob chooses random bases" },
      { id: 6, description: "Bob measures photons" },
      { id: 7, description: "Alice and Bob compare bases publicly" },
      { id: 8, description: "Key sifting - keep matched bases" },
      { id: 9, description: "Error checking on sample" },
      { id: 10, description: "Final key established" }
    ];

    this.tutorial = {
      index: 0,
      steps: [
        "Control Panel: Set bit count, speed, and Eve options.",
        "Visualization: Watch photons move from Alice to Bob.",
        "Tables: Track each bit, basis, and sifted key in real-time.",
        "Results: Inspect error rate and security verdict.",
        "Advanced: Use charts, exports, and comparison mode for analysis."
      ]
    };

    this.elements = this.collectElements();
  }

  createEmptyData() {
    return {
      alice: { bits: [], bases: [], qubits: [] },
      bob: { bases: [], measurements: [], bits: [] },
      eve: { detected: false, intercepted: [] },
      results: {
        key: [],
        errorRate: 0,
        secure: true,
        matchedIndices: [],
        basisMatchRate: 0,
        executionTimeMs: 0
      }
    };
  }

  collectElements() {
    return {
      bitCount: document.getElementById("bitCount"),
      speedRange: document.getElementById("speedRange"),
      speedValue: document.getElementById("speedValue"),
      eveToggle: document.getElementById("eveToggle"),
      startBtn: document.getElementById("startBtn"),
      stepBtn: document.getElementById("stepBtn"),
      stopBtn: document.getElementById("stopBtn"),
      resetBtn: document.getElementById("resetBtn"),
      advancedSettings: document.getElementById("advancedSettings"),
      polarizationScheme: document.getElementById("polarizationScheme"),
      customErrorRate: document.getElementById("customErrorRate"),
      eveCount: document.getElementById("eveCount"),
      noiseLevel: document.getElementById("noiseLevel"),
      noiseValue: document.getElementById("noiseValue"),
      comparisonMode: document.getElementById("comparisonMode"),
      currentStepLabel: document.getElementById("currentStepLabel"),
      stepExplanation: document.getElementById("stepExplanation"),
      loadingSpinner: document.getElementById("loadingSpinner"),
      canvasShell: document.querySelector(".canvas-shell"),
      tableCards: Array.from(document.querySelectorAll(".table-card")),
      aliceTableBody: document.querySelector("#aliceTable tbody"),
      bobTableBody: document.querySelector("#bobTable tbody"),
      comparisonTableBody: document.querySelector("#comparisonTable tbody"),
      keyTableBody: document.querySelector("#keyTable tbody"),
      finalKey: document.getElementById("finalKey"),
      keyLength: document.getElementById("keyLength"),
      errorRate: document.getElementById("errorRate"),
      securityStatus: document.getElementById("securityStatus"),
      detectionStatus: document.getElementById("detectionStatus"),
      resultsPanel: document.querySelector(".results-panel"),
      withoutEveMetrics: document.getElementById("withoutEveMetrics"),
      withEveMetrics: document.getElementById("withEveMetrics"),
      classicalVsQuantum: document.getElementById("classicalVsQuantum"),
      performanceMetrics: document.getElementById("performanceMetrics"),
      successRateChart: document.getElementById("successRateChart"),
      errorRateChart: document.getElementById("errorRateChart"),
      basisMatchChart: document.getElementById("basisMatchChart"),
      toggleInfoBtn: document.getElementById("toggleInfoBtn"),
      infoContent: document.getElementById("infoContent"),
      startTutorialBtn: document.getElementById("startTutorialBtn"),
      tutorialOverlay: document.getElementById("tutorialOverlay"),
      tutorialText: document.getElementById("tutorialText"),
      tutorialPrev: document.getElementById("tutorialPrev"),
      tutorialNext: document.getElementById("tutorialNext"),
      tutorialClose: document.getElementById("tutorialClose"),
      quizForm: document.getElementById("quizForm"),
      quizFeedback: document.getElementById("quizFeedback"),
      exportJsonBtn: document.getElementById("exportJsonBtn"),
      exportCsvBtn: document.getElementById("exportCsvBtn"),
      exportPdfBtn: document.getElementById("exportPdfBtn"),
      screenshotBtn: document.getElementById("screenshotBtn"),
      shareUrlBtn: document.getElementById("shareUrlBtn"),
      shareUrlOutput: document.getElementById("shareUrlOutput")
    };
  }

  init() {
    this.bindEvents();
    this.applyUrlParams();
    this.restoreLastRun();
    this.initCharts();
    this.updateStepInfo(0, "Ready to begin. Configure controls and launch the simulation.");
    this.visualizer.clear();

    const tutorialSeen = localStorage.getItem(STORAGE_KEYS.TUTORIAL_SEEN);
    if (!tutorialSeen) {
      this.openTutorial();
    }
  }

  bindEvents() {
    this.elements.startBtn.addEventListener("click", () => {
      this.startSimulation().catch((error) => {
        console.error("Start simulation failed", error);
        showNotification("Failed to start simulation.", "error");
        this.updateControlState(false);
      });
    });

    this.elements.stepBtn.addEventListener("click", () => {
      this.stepByStep().catch((error) => {
        console.error("Step-by-step failed", error);
        showNotification("Step execution failed.", "error");
        this.updateControlState(false);
      });
    });

    this.elements.stopBtn.addEventListener("click", () => this.stopSimulation());
    this.elements.resetBtn.addEventListener("click", () => this.resetSimulation());

    this.elements.speedRange.addEventListener("input", (event) => {
      this.speed = Number(event.target.value);
      this.elements.speedValue.textContent = `${this.speed} ms`;
    });

    this.elements.noiseLevel.addEventListener("input", (event) => {
      this.elements.noiseValue.textContent = `${event.target.value}%`;
    });

    this.elements.eveToggle.addEventListener("change", () => {
      this.elements.eveCount.disabled = !this.elements.eveToggle.checked;
      this.visualizer.showEve = this.elements.eveToggle.checked;
      this.visualizer.invalidateStaticLayer();
      this.visualizer.clear();
    });

    this.elements.toggleInfoBtn.addEventListener("click", () => this.toggleInfoPanel());
    this.elements.startTutorialBtn.addEventListener("click", () => this.openTutorial());
    this.elements.tutorialPrev.addEventListener("click", () => this.previousTutorialStep());
    this.elements.tutorialNext.addEventListener("click", () => this.nextTutorialStep());
    this.elements.tutorialClose.addEventListener("click", () => this.closeTutorial());

    this.elements.quizForm.addEventListener("submit", (event) => {
      event.preventDefault();
      this.gradeQuiz();
    });

    this.elements.exportJsonBtn.addEventListener("click", () => this.exportJSON());
    this.elements.exportCsvBtn.addEventListener("click", () => this.exportCSV());
    this.elements.exportPdfBtn.addEventListener("click", () => this.exportPDF());
    this.elements.screenshotBtn.addEventListener("click", () => this.captureScreenshot());
    this.elements.shareUrlBtn.addEventListener("click", () => this.shareViaURL());
  }

  readSettings() {
    const polarizationScheme = this.elements.polarizationScheme.value;
    const customErrorRate = Number(this.elements.customErrorRate.value) / 100;
    const eveCount = Number(this.elements.eveCount.value);
    const noiseLevel = Number(this.elements.noiseLevel.value) / 100;
    const comparisonMode = Boolean(this.elements.comparisonMode.checked);

    return {
      polarizationScheme,
      customErrorRate,
      eveCount,
      noiseLevel,
      comparisonMode
    };
  }

  validateBitCount() {
    const numBits = Number(this.elements.bitCount.value);
    if (!Number.isInteger(numBits) || numBits < 8 || numBits > 32) {
      throw new Error("Number of bits must be an integer between 8 and 32.");
    }
    return numBits;
  }

  prepareSimulation(mode) {
    const numBits = this.validateBitCount();
    const hasEavesdropper = this.elements.eveToggle.checked;
    const settings = this.readSettings();

    this.simulationData = this.createEmptyData();
    this.currentStep = 0;
    this.mode = mode;
    this.running = true;
    this.stopRequested = false;
    this.performanceStart = performance.now();

    this.protocol = new BB84Protocol(numBits, hasEavesdropper, settings);
    this.visualizer.showEve = hasEavesdropper;
    this.visualizer.invalidateStaticLayer();
    this.visualizer.clear();
    this.tableCacheKey = "";
    this.resultCacheKey = "";
    this.updateControlState(true);
    this.elements.loadingSpinner.classList.remove("hidden");
    this.updateTables(true);
    this.updateResults([], 0, true, false, true);
  }

  async startSimulation() {
    if (this.running) {
      showNotification("Simulation is already running.", "info");
      return;
    }

    try {
      this.prepareSimulation("auto");
      showNotification("Automatic simulation started.", "info");

      while (this.running && this.currentStep < this.steps.length) {
        await this.executeStep(this.currentStep);
        this.currentStep += 1;

        if (this.currentStep < this.steps.length && this.running) {
          await sleep(this.speed);
        }
      }

      if (this.currentStep >= this.steps.length && this.running) {
        await this.finishSimulation();
      }
    } catch (error) {
      console.error("Error in automatic simulation", error);
      showNotification(error.message || "Simulation failed.", "error");
    } finally {
      this.running = false;
      this.updateControlState(false);
      this.elements.loadingSpinner.classList.add("hidden");
    }
  }

  async stepByStep() {
    try {
      if (!this.running || this.mode !== "manual") {
        this.prepareSimulation("manual");
        showNotification("Step-by-step mode ready.", "success");
      }

      if (this.currentStep >= this.steps.length) {
        await this.finishSimulation();
        return;
      }

      await this.executeStep(this.currentStep);
      this.currentStep += 1;

      if (this.currentStep >= this.steps.length) {
        await this.finishSimulation();
        this.running = false;
        this.updateControlState(false);
        this.elements.loadingSpinner.classList.add("hidden");
      }
    } catch (error) {
      console.error("Step-by-step error", error);
      showNotification(error.message || "Unable to execute this step.", "error");
      this.running = false;
      this.updateControlState(false);
      this.elements.loadingSpinner.classList.add("hidden");
    }
  }

  stopSimulation() {
    this.stopRequested = true;
    this.running = false;
    this.elements.loadingSpinner.classList.add("hidden");
    this.updateControlState(false);
    this.updateStepInfo(this.currentStep, "Simulation stopped by user.");
    showNotification("Simulation stopped.", "info");
  }

  resetSimulation() {
    this.running = false;
    this.stopRequested = false;
    this.mode = "idle";
    this.currentStep = 0;
    this.simulationData = this.createEmptyData();
    this.protocol = null;

    this.elements.loadingSpinner.classList.add("hidden");
    this.updateControlState(false);
    this.updateStepInfo(0, "Ready to begin. Configure controls and launch the simulation.");
    this.tableCacheKey = "";
    this.resultCacheKey = "";
    this.updateTables(true);
    this.updateResults([], 0, true, false, true);

    this.elements.withoutEveMetrics.textContent = "Run comparison mode to view secure baseline metrics.";
    this.elements.withEveMetrics.textContent = "Run comparison mode to view interception impact metrics.";
    this.elements.performanceMetrics.textContent = "No run yet.";
    this.elements.shareUrlOutput.value = "";
    this.elements.quizFeedback.textContent = "";

    this.visualizer.clear();
    showNotification("Simulation reset.", "success");
  }

  async executeStep(stepNumber) {
    if (this.stopRequested || !this.running) {
      return;
    }

    const step = this.steps[stepNumber];
    let description = step.description;
    this.updateStepInfo(step.id, description);

    switch (stepNumber) {
      case 0:
        this.simulationData.alice.bits = this.protocol.generateRandomBits(this.protocol.numBits);
        description = "Alice generated random raw bits to encode into photons.";
        break;

      case 1:
        this.simulationData.alice.bases = this.protocol.generateRandomBases(this.protocol.numBits);
        description = "Alice picked random polarization bases (+ or ×).";
        break;

      case 2:
        this.simulationData.alice.qubits = this.protocol.encodeQubits(
          this.simulationData.alice.bits,
          this.simulationData.alice.bases
        );
        description = "Alice encoded bits into quantum states |0⟩, |1⟩, |+⟩, |-⟩.";
        break;

      case 3:
        description = "Photons are traveling from Alice through the quantum channel.";
        await this.animateTransmissionPhase("alice");
        break;

      case 4:
        if (this.protocol.hasEavesdropper) {
          description = "Eve intercepts photons and may disturb their states.";
          await this.animateTransmissionPhase("eve");
        } else {
          description = "Eve is disabled. Channel remains unobserved by attackers.";
        }
        break;

      case 5:
        this.simulationData.bob.bases = this.protocol.generateRandomBases(this.protocol.numBits);
        description = "Bob selected random measurement bases independently.";
        break;

      case 6: {
        const measurement = this.protocol.measureQubits(
          this.simulationData.alice.qubits,
          this.simulationData.alice.bases,
          this.simulationData.bob.bases,
          this.protocol.hasEavesdropper
        );

        this.simulationData.bob.measurements = measurement.bobMeasurements;
        this.simulationData.bob.bits = measurement.bobBits;
        this.simulationData.eve.intercepted = measurement.eveIntercepted;
        description = "Bob measured photons, obtaining probabilistic outcomes.";
        await this.animateTransmissionPhase("bob");
        break;
      }

      case 7: {
        const comparisons = this.simulationData.alice.bases.map((basis, index) => ({
          index,
          aliceBasis: basis,
          bobBasis: this.simulationData.bob.bases[index],
          matched: basis === this.simulationData.bob.bases[index]
        }));

        this.simulationData.results.matchedIndices = comparisons.filter((item) => item.matched).map((item) => item.index);
        this.simulationData.results.basisMatchRate =
          this.simulationData.results.matchedIndices.length / Math.max(1, this.protocol.numBits);

        description = "Alice and Bob publicly compared bases and marked matching positions.";
        break;
      }

      case 8: {
        const sifted = this.protocol.siftKey(
          this.simulationData.alice.bits,
          this.simulationData.alice.bases,
          this.simulationData.bob.bases,
          this.simulationData.bob.bits
        );

        this.simulationData.results.matchedIndices = sifted.matchedIndices;
        this.simulationData.results.key = sifted.key;
        description = "They discarded unmatched bases and kept the sifted key candidates.";

        sifted.matchedIndices.forEach((index) => highlightMatchedBases(index));
        break;
      }

      case 9: {
        const errorRate = this.protocol.calculateErrorRate(
          this.simulationData.alice.bits,
          this.simulationData.bob.bits,
          this.simulationData.results.matchedIndices
        );
        const eveDetected = this.protocol.detectEavesdropper(errorRate);

        this.simulationData.results.errorRate = errorRate;
        this.simulationData.eve.detected = eveDetected;
        this.simulationData.results.secure = !eveDetected;
        description = "A sample of matched bits was checked to estimate error rate and detect Eve.";
        break;
      }

      case 10:
        if (this.simulationData.eve.detected) {
          description = "Eavesdropper detected! Key considered compromised.";
        } else {
          description = "Final key established. Channel appears secure under test threshold.";
        }
        break;

      default:
        break;
    }

    this.updateStepInfo(step.id, description);
    this.updateTables();
    this.updateResults(
      this.simulationData.results.key,
      this.simulationData.results.errorRate,
      this.simulationData.results.secure,
      true
    );
  }

  async animateTransmissionPhase(phase) {
    const maxToAnimate = Math.min(6, this.simulationData.alice.qubits.length);
    const hopDuration = clamp(Math.round(this.speed * 0.55), 260, 1100);

    this.elements.canvasShell.classList.add("streaming");

    for (let i = 0; i < maxToAnimate; i += 1) {
      if (this.stopRequested || !this.running) {
        this.elements.canvasShell.classList.remove("streaming");
        return;
      }

      const state = this.simulationData.alice.qubits[i] || PHOTON_STATES.RECT_0;
      const basis = this.simulationData.alice.bases[i] || RECTILINEAR_BASIS;

      if (phase === "alice") {
        await this.visualizer.animateTransmission(
          this.visualizer.positions.alice,
          this.protocol.hasEavesdropper ? this.visualizer.positions.eve : this.visualizer.positions.bob,
          state,
          basis,
          hopDuration
        );
      }

      if (phase === "eve" && this.protocol.hasEavesdropper) {
        await this.visualizer.animateTransmission(
          this.visualizer.positions.eve,
          this.visualizer.positions.bob,
          state,
          basis,
          hopDuration
        );
      }

      if (phase === "bob") {
        await this.visualizer.animateTransmission(
          this.protocol.hasEavesdropper ? this.visualizer.positions.eve : this.visualizer.positions.alice,
          this.visualizer.positions.bob,
          state,
          basis,
          hopDuration
        );
      }

      await sleep(Math.max(40, this.speed / 15));
    }

    this.elements.canvasShell.classList.remove("streaming");
  }

  buildTableCacheKey(basisMap, aliceRows, bobRows, comparisonRows, keyRows) {
    return [
      this.elements.polarizationScheme.value,
      aliceRows.map((row) => `${row.bit}${basisMap[row.basis] || row.basis}${row.qubit}`).join(""),
      bobRows.map((row) => `${basisMap[row.basis] || row.basis}${row.measurement}${row.bit}`).join(""),
      comparisonRows.map((row) => (row.matched ? "1" : "0")).join(""),
      keyRows.map((row) => `${row.sourceIndex}:${row.bit}`).join("|")
    ].join("#");
  }

  updateTables(force = false) {
    const basisMap = BASIS_DISPLAY[this.elements.polarizationScheme.value] || BASIS_DISPLAY.standard;

    const aliceRows = this.simulationData.alice.bits.map((bit, index) => ({
      index,
      bit,
      basis: this.simulationData.alice.bases[index] || "-",
      qubit: this.simulationData.alice.qubits[index] || "-"
    }));

    const bobRows = Array.from({ length: this.simulationData.alice.bits.length || this.simulationData.bob.bases.length }).map(
      (_, index) => ({
        index,
        basis: this.simulationData.bob.bases[index] || "-",
        measurement: this.simulationData.bob.measurements[index] || "-",
        bit: this.simulationData.bob.bits[index] ?? "-"
      })
    );

    const comparisonRows = this.simulationData.alice.bases.map((aliceBasis, index) => {
      const bobBasis = this.simulationData.bob.bases[index] || "-";
      return {
        index,
        aliceBasis,
        bobBasis,
        matched: aliceBasis === bobBasis
      };
    });

    const keyRows = this.simulationData.results.key.map((bit, keyPos) => ({
      keyPos,
      sourceIndex: this.simulationData.results.matchedIndices[keyPos],
      bit
    }));

    const tableCacheKey = this.buildTableCacheKey(basisMap, aliceRows, bobRows, comparisonRows, keyRows);
    if (!force && tableCacheKey === this.tableCacheKey) {
      return;
    }
    this.tableCacheKey = tableCacheKey;

    this.elements.aliceTableBody.innerHTML = generateTableHTML(aliceRows, (row) => {
      return `<tr data-index='${row.index}'><td>${row.index}</td><td>${row.bit}</td><td>${basisMap[row.basis] || row.basis}</td><td>${row.qubit}</td></tr>`;
    });

    this.elements.bobTableBody.innerHTML = generateTableHTML(bobRows, (row) => {
      return `<tr data-index='${row.index}'><td>${row.index}</td><td>${basisMap[row.basis] || row.basis}</td><td>${row.measurement}</td><td>${row.bit}</td></tr>`;
    });

    this.elements.comparisonTableBody.innerHTML = generateTableHTML(comparisonRows, (row) => {
      const className = row.matched ? "matched-row" : "unmatched-row";
      const status = row.matched ? "Matched" : "Unmatched";
      return `<tr data-index='${row.index}' class='${className}'><td>${row.index}</td><td>${basisMap[row.aliceBasis] || row.aliceBasis}</td><td>${basisMap[row.bobBasis] || row.bobBasis}</td><td>${status}</td></tr>`;
    });

    this.elements.keyTableBody.innerHTML = generateTableHTML(keyRows, (row) => {
      return `<tr data-index='${row.sourceIndex}'><td>${row.keyPos}</td><td>${row.sourceIndex}</td><td>${row.bit}</td></tr>`;
    });

    this.elements.tableCards.forEach((card, index) => {
      card.style.setProperty("--table-stagger", `${index * 35}ms`);
      card.classList.remove("updating");
      requestAnimationFrame(() => card.classList.add("updating"));
    });
  }

  updateResults(key, errorRate, secure, animate = false, force = false) {
    const formattedKey = formatBinary(key) || "-";
    const resultCacheKey = [
      formattedKey,
      key.length,
      errorRate.toFixed(4),
      secure ? "1" : "0",
      this.protocol?.hasEavesdropper ? "1" : "0",
      this.simulationData.eve.detected ? "1" : "0"
    ].join("#");

    if (!force && resultCacheKey === this.resultCacheKey) {
      return;
    }
    this.resultCacheKey = resultCacheKey;

    this.elements.finalKey.textContent = formattedKey;
    this.elements.keyLength.textContent = `${key.length}`;
    this.elements.errorRate.textContent = `${(errorRate * 100).toFixed(2)}%`;

    const securityClass = secure ? "safe" : "compromised";
    this.elements.securityStatus.className = `status-pill ${securityClass}`;
    this.elements.securityStatus.textContent = secure ? "Safe" : "Compromised";

    let detectionText = "No evidence of Eve";
    let detectionClass = "safe";

    if (this.protocol && this.protocol.hasEavesdropper && this.simulationData.eve.detected) {
      detectionText = "Eve detected";
      detectionClass = "compromised";
    } else if (this.protocol && this.protocol.hasEavesdropper) {
      detectionText = "Eve not detected";
      detectionClass = "pending";
    }

    this.elements.detectionStatus.className = `status-pill ${detectionClass}`;
    this.elements.detectionStatus.textContent = detectionText;

    if (animate) {
      this.elements.resultsPanel.classList.remove("active");
      this.elements.finalKey.classList.remove("key-flash");
      requestAnimationFrame(() => {
        this.elements.resultsPanel.classList.add("active");
        this.elements.finalKey.classList.add("key-flash");
      });
    }
  }

  updateStepInfo(stepNumber, description) {
    this.elements.currentStepLabel.textContent = `Step ${stepNumber}: ${this.steps[stepNumber]?.description || "Status"}`;
    this.elements.stepExplanation.textContent = description;
    this.elements.currentStepLabel.classList.remove("step-live");
    requestAnimationFrame(() => this.elements.currentStepLabel.classList.add("step-live"));
  }

  updateControlState(isRunning) {
    this.elements.startBtn.disabled = isRunning;
    this.elements.stopBtn.disabled = !isRunning;
    this.elements.bitCount.disabled = isRunning;
  }

  async finishSimulation() {
    if (!this.protocol) {
      return;
    }

    this.simulationData.results.executionTimeMs = performance.now() - this.performanceStart;
    this.running = false;
    this.stopRequested = false;

    const errorPercent = (this.simulationData.results.errorRate * 100).toFixed(2);
    const keyLength = this.simulationData.results.key.length;

    this.elements.performanceMetrics.textContent =
      `Runtime ${this.simulationData.results.executionTimeMs.toFixed(0)} ms | ` +
      `Basis match ${(this.simulationData.results.basisMatchRate * 100).toFixed(1)}% | ` +
      `Key length ${keyLength}`;

    this.elements.classicalVsQuantum.textContent =
      `Classical channels cannot inherently reveal interception, while BB84 flags disturbances above ${(EAVESDROP_THRESHOLD * 100).toFixed(0)}% threshold.`;

    this.persistRun();
    this.updateCharts();

    if (this.readSettings().comparisonMode) {
      this.runComparisonMode();
    }

    showNotification(
      this.simulationData.eve.detected
        ? `Simulation finished: possible eavesdropping detected (${errorPercent}% error).`
        : `Simulation finished: secure key established (${keyLength} bits).`,
      this.simulationData.eve.detected ? "error" : "success"
    );
  }

  runComparisonMode() {
    try {
      const numBits = this.validateBitCount();
      const settings = this.readSettings();

      const sharedAliceBits = this.protocol.generateRandomBits(numBits);
      const sharedAliceBases = this.protocol.generateRandomBases(numBits);
      const sharedBobBases = this.protocol.generateRandomBases(numBits);

      const protocolNoEve = new BB84Protocol(numBits, false, settings);
      const qubitsNoEve = protocolNoEve.encodeQubits(sharedAliceBits, sharedAliceBases);
      const measurementNoEve = protocolNoEve.measureQubits(
        qubitsNoEve,
        sharedAliceBases,
        sharedBobBases,
        false
      );
      const siftNoEve = protocolNoEve.siftKey(sharedAliceBits, sharedAliceBases, sharedBobBases, measurementNoEve.bobBits);
      const errorNoEve = protocolNoEve.calculateErrorRate(sharedAliceBits, measurementNoEve.bobBits, siftNoEve.matchedIndices);

      const protocolWithEve = new BB84Protocol(numBits, true, settings);
      const qubitsWithEve = protocolWithEve.encodeQubits(sharedAliceBits, sharedAliceBases);
      const measurementWithEve = protocolWithEve.measureQubits(
        qubitsWithEve,
        sharedAliceBases,
        sharedBobBases,
        true
      );
      const siftWithEve = protocolWithEve.siftKey(sharedAliceBits, sharedAliceBases, sharedBobBases, measurementWithEve.bobBits);
      const errorWithEve = protocolWithEve.calculateErrorRate(
        sharedAliceBits,
        measurementWithEve.bobBits,
        siftWithEve.matchedIndices
      );

      this.elements.withoutEveMetrics.textContent =
        `Error ${(errorNoEve * 100).toFixed(2)}%, Key ${siftNoEve.key.length} bits, ` +
        `Secure: ${errorNoEve <= EAVESDROP_THRESHOLD ? "Yes" : "No"}`;

      this.elements.withEveMetrics.textContent =
        `Error ${(errorWithEve * 100).toFixed(2)}%, Key ${siftWithEve.key.length} bits, ` +
        `Detected: ${errorWithEve > EAVESDROP_THRESHOLD ? "Likely" : "Not clear"}`;
    } catch (error) {
      console.error("Comparison mode failed", error);
      showNotification("Comparison mode could not be computed.", "error");
    }
  }

  gradeQuiz() {
    const selected = document.querySelector("input[name='quiz-q1']:checked");
    if (!selected) {
      this.elements.quizFeedback.textContent = "Please pick an answer first.";
      this.elements.quizFeedback.style.color = "#e67e22";
      return;
    }

    if (selected.value === "b") {
      this.elements.quizFeedback.textContent = "Correct: Wrong-basis measurements add detectable errors.";
      this.elements.quizFeedback.style.color = "#27ae60";
    } else {
      this.elements.quizFeedback.textContent = "Not quite. Eve usually disturbs qubits when bases mismatch.";
      this.elements.quizFeedback.style.color = "#e74c3c";
    }
  }

  toggleInfoPanel() {
    const collapsed = this.elements.infoContent.classList.toggle("collapsed");
    this.elements.toggleInfoBtn.setAttribute("aria-expanded", String(!collapsed));
    this.elements.toggleInfoBtn.innerHTML = collapsed
      ? "<i class='fa-solid fa-chevron-down'></i> Expand"
      : "<i class='fa-solid fa-chevron-up'></i> Collapse";
  }

  openTutorial() {
    this.tutorial.index = 0;
    this.elements.tutorialOverlay.classList.remove("hidden");
    this.elements.tutorialOverlay.setAttribute("aria-hidden", "false");
    this.renderTutorialStep();
  }

  closeTutorial() {
    this.elements.tutorialOverlay.classList.add("hidden");
    this.elements.tutorialOverlay.setAttribute("aria-hidden", "true");
    localStorage.setItem(STORAGE_KEYS.TUTORIAL_SEEN, "true");
  }

  nextTutorialStep() {
    if (this.tutorial.index < this.tutorial.steps.length - 1) {
      this.tutorial.index += 1;
      this.renderTutorialStep();
      return;
    }
    this.closeTutorial();
  }

  previousTutorialStep() {
    if (this.tutorial.index > 0) {
      this.tutorial.index -= 1;
      this.renderTutorialStep();
    }
  }

  renderTutorialStep() {
    this.elements.tutorialText.textContent = this.tutorial.steps[this.tutorial.index];
    this.elements.tutorialPrev.disabled = this.tutorial.index === 0;
    this.elements.tutorialNext.textContent =
      this.tutorial.index === this.tutorial.steps.length - 1 ? "Finish" : "Next";
  }

  initCharts() {
    if (typeof Chart === "undefined") {
      showNotification("Chart.js failed to load; charts are unavailable.", "error");
      return;
    }

    this.charts.success = new Chart(this.elements.successRateChart, {
      type: "line",
      data: {
        labels: [],
        datasets: [
          {
            label: "Secure Simulation Rate (%)",
            data: [],
            borderColor: "#3498db",
            backgroundColor: "rgba(52,152,219,0.18)",
            tension: 0.35,
            fill: true
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            max: 100
          }
        }
      }
    });

    this.charts.error = new Chart(this.elements.errorRateChart, {
      type: "bar",
      data: {
        labels: ["0-5%", "5-10%", "10-15%", "15-20%", "20%+"],
        datasets: [
          {
            label: "Simulation Count",
            data: [0, 0, 0, 0, 0],
            backgroundColor: [
              "rgba(39, 174, 96, 0.7)",
              "rgba(52, 152, 219, 0.7)",
              "rgba(241, 196, 15, 0.7)",
              "rgba(230, 126, 34, 0.7)",
              "rgba(231, 76, 60, 0.7)"
            ]
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    });

    this.charts.basis = new Chart(this.elements.basisMatchChart, {
      type: "pie",
      data: {
        labels: ["Matched", "Unmatched"],
        datasets: [
          {
            data: [50, 50],
            backgroundColor: ["#27ae60", "#e74c3c"]
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    });

    this.updateCharts();
  }

  updateCharts() {
    if (!this.charts.success || !this.charts.error || !this.charts.basis) {
      return;
    }

    const labels = this.history.map((entry, index) => `Run ${index + 1}`);

    let secureCount = 0;
    const successSeries = this.history.map((entry, index) => {
      if (entry.secure) {
        secureCount += 1;
      }
      return Number(((secureCount / (index + 1)) * 100).toFixed(2));
    });

    this.charts.success.data.labels = labels;
    this.charts.success.data.datasets[0].data = successSeries;
    this.charts.success.update();

    const distribution = [0, 0, 0, 0, 0];
    this.history.forEach((entry) => {
      const percent = entry.errorRate * 100;
      if (percent < 5) {
        distribution[0] += 1;
      } else if (percent < 10) {
        distribution[1] += 1;
      } else if (percent < 15) {
        distribution[2] += 1;
      } else if (percent < 20) {
        distribution[3] += 1;
      } else {
        distribution[4] += 1;
      }
    });

    this.charts.error.data.datasets[0].data = distribution;
    this.charts.error.update();

    const latest = this.history[this.history.length - 1];
    const matchRate = latest ? latest.basisMatchRate : 0.5;
    this.charts.basis.data.datasets[0].data = [
      Number((matchRate * 100).toFixed(2)),
      Number(((1 - matchRate) * 100).toFixed(2))
    ];
    this.charts.basis.update();
  }

  persistRun() {
    const snapshot = {
      timestamp: new Date().toISOString(),
      numBits: this.protocol.numBits,
      hasEavesdropper: this.protocol.hasEavesdropper,
      key: this.simulationData.results.key,
      errorRate: this.simulationData.results.errorRate,
      secure: this.simulationData.results.secure,
      basisMatchRate: this.simulationData.results.basisMatchRate,
      executionTimeMs: this.simulationData.results.executionTimeMs,
      data: this.simulationData
    };

    localStorage.setItem(STORAGE_KEYS.LAST_RUN, JSON.stringify(snapshot));

    this.history.push(snapshot);
    this.history = this.history.slice(-30);
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(this.history));
  }

  restoreLastRun() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.LAST_RUN);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.data) {
        return;
      }

      this.simulationData = parsed.data;
      this.updateTables();
      this.updateResults(
        this.simulationData.results.key,
        this.simulationData.results.errorRate,
        this.simulationData.results.secure,
        false
      );

      this.elements.performanceMetrics.textContent =
        `Last run ${new Date(parsed.timestamp).toLocaleString()} | ` +
        `Runtime ${(parsed.executionTimeMs || 0).toFixed(0)} ms`;

      showNotification("Loaded previous simulation from local storage.", "info");
    } catch (error) {
      console.error("Failed to restore last run", error);
    }
  }

  loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error("Failed to load history", error);
      return [];
    }
  }

  exportJSON() {
    try {
      if (!this.protocol) {
        showNotification("Run a simulation before exporting.", "error");
        return;
      }

      const report = {
        generatedAt: new Date().toISOString(),
        settings: {
          numBits: this.protocol.numBits,
          hasEavesdropper: this.protocol.hasEavesdropper,
          speedMs: this.speed,
          ...this.readSettings()
        },
        simulation: this.simulationData
      };

      downloadBlob(JSON.stringify(report, null, 2), "application/json", "bb84-report.json");
      showNotification("JSON report exported.", "success");
    } catch (error) {
      console.error("JSON export failed", error);
      showNotification("Failed to export JSON.", "error");
    }
  }

  exportCSV() {
    try {
      if (!this.protocol) {
        showNotification("Run a simulation before exporting.", "error");
        return;
      }

      const rows = [
        ["index", "alice_bit", "alice_basis", "bob_basis", "bob_bit", "basis_match"].join(",")
      ];

      for (let i = 0; i < this.protocol.numBits; i += 1) {
        const match = this.simulationData.alice.bases[i] === this.simulationData.bob.bases[i] ? "yes" : "no";
        rows.push(
          [
            i,
            this.simulationData.alice.bits[i] ?? "",
            this.simulationData.alice.bases[i] ?? "",
            this.simulationData.bob.bases[i] ?? "",
            this.simulationData.bob.bits[i] ?? "",
            match
          ].join(",")
        );
      }

      rows.push("");
      rows.push(`key,${formatBinary(this.simulationData.results.key)}`);
      rows.push(`error_rate,${(this.simulationData.results.errorRate * 100).toFixed(2)}%`);
      rows.push(`secure,${this.simulationData.results.secure}`);

      downloadBlob(rows.join("\n"), "text/csv;charset=utf-8", "bb84-report.csv");
      showNotification("CSV exported.", "success");
    } catch (error) {
      console.error("CSV export failed", error);
      showNotification("Failed to export CSV.", "error");
    }
  }

  exportPDF() {
    try {
      if (!this.protocol) {
        showNotification("Run a simulation before exporting.", "error");
        return;
      }
      if (!window.jspdf || !window.jspdf.jsPDF) {
        showNotification("PDF library unavailable.", "error");
        return;
      }

      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF();
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(16);
      pdf.text("BB84 Quantum Key Distribution Report", 12, 16);

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(11);
      pdf.text(`Date: ${new Date().toLocaleString()}`, 12, 24);
      pdf.text(`Bits: ${this.protocol.numBits}`, 12, 31);
      pdf.text(`Eavesdropper enabled: ${this.protocol.hasEavesdropper ? "Yes" : "No"}`, 12, 38);
      pdf.text(`Final key: ${formatBinary(this.simulationData.results.key) || "-"}`, 12, 45);
      pdf.text(`Key length: ${this.simulationData.results.key.length}`, 12, 52);
      pdf.text(`Error rate: ${(this.simulationData.results.errorRate * 100).toFixed(2)}%`, 12, 59);
      pdf.text(`Security status: ${this.simulationData.results.secure ? "Safe" : "Compromised"}`, 12, 66);

      pdf.text("Sample Data (index, Alice bit/basis, Bob bit/basis):", 12, 76);
      const maxRows = Math.min(15, this.protocol.numBits);
      let y = 84;

      for (let i = 0; i < maxRows; i += 1) {
        const line =
          `${i}: ${this.simulationData.alice.bits[i]} ${this.simulationData.alice.bases[i]} | ` +
          `${this.simulationData.bob.bits[i]} ${this.simulationData.bob.bases[i]}`;
        pdf.text(line, 12, y);
        y += 6;
      }

      pdf.save("bb84-report.pdf");
      showNotification("PDF report downloaded.", "success");
    } catch (error) {
      console.error("PDF export failed", error);
      showNotification("Failed to generate PDF report.", "error");
    }
  }

  async captureScreenshot() {
    try {
      if (typeof html2canvas === "undefined") {
        showNotification("Screenshot library unavailable.", "error");
        return;
      }
      const appRoot = document.getElementById("appMain");
      const canvas = await html2canvas(appRoot, {
        scale: 2,
        backgroundColor: "#ecf0f1"
      });

      canvas.toBlob((blob) => {
        if (!blob) {
          showNotification("Screenshot generation failed.", "error");
          return;
        }
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = "bb84-screenshot.png";
        anchor.click();
        URL.revokeObjectURL(url);
      });

      showNotification("Screenshot captured.", "success");
    } catch (error) {
      console.error("Screenshot failed", error);
      showNotification("Unable to capture screenshot.", "error");
    }
  }

  shareViaURL() {
    try {
      if (!this.protocol) {
        showNotification("Run a simulation before creating a share URL.", "error");
        return;
      }

      const params = new URLSearchParams();
      params.set("bits", String(this.protocol.numBits));
      params.set("eve", this.protocol.hasEavesdropper ? "1" : "0");
      params.set("error", this.simulationData.results.errorRate.toFixed(4));
      params.set("keyLen", String(this.simulationData.results.key.length));
      params.set("secure", this.simulationData.results.secure ? "1" : "0");
      params.set("speed", String(this.speed));

      const shareURL = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
      this.elements.shareUrlOutput.value = shareURL;

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(shareURL)
          .then(() => showNotification("Share URL copied to clipboard.", "success"))
          .catch(() => showNotification("Share URL generated.", "info"));
      } else {
        showNotification("Share URL generated.", "info");
      }
    } catch (error) {
      console.error("Share URL failed", error);
      showNotification("Could not generate share URL.", "error");
    }
  }

  applyUrlParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.has("bits")) {
        const bits = Number(params.get("bits"));
        if (Number.isInteger(bits) && bits >= 8 && bits <= 32) {
          this.elements.bitCount.value = String(bits);
        }
      }

      if (params.has("eve")) {
        this.elements.eveToggle.checked = params.get("eve") === "1";
        this.elements.eveCount.disabled = !this.elements.eveToggle.checked;
      }

      if (params.has("speed")) {
        const speed = Number(params.get("speed"));
        if (speed >= 100 && speed <= 2000) {
          this.speed = speed;
          this.elements.speedRange.value = String(speed);
          this.elements.speedValue.textContent = `${speed} ms`;
        }
      }

      if (params.has("error") || params.has("keyLen") || params.has("secure")) {
        const err = Number(params.get("error") || 0);
        const keyLen = Number(params.get("keyLen") || 0);
        const secure = params.get("secure") === "1";
        this.elements.shareUrlOutput.value = window.location.href;
        this.elements.performanceMetrics.textContent =
          `Shared summary: key length ${keyLen}, error ${(err * 100).toFixed(2)}%, secure ${secure ? "Yes" : "No"}`;
      }
    } catch (error) {
      console.error("Failed to apply URL params", error);
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  try {
    const controller = new SimulationController();
    controller.init();
    window.bb84Controller = controller;
  } catch (error) {
    console.error("Fatal initialization error", error);
    showNotification("Simulator failed to initialize. Check console logs.", "error");
  }
});
