// ── State ──────────────────────────────────────────────
let currentLevel = null;
let targetText = "";
let startTime = null;
let exerciseActive = false;
let wpmThreshold = 0;
let accuracyThreshold = 0;

// ── Screen navigation ──────────────────────────────────
function showScreen(name) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  document.getElementById("screen-" + name).classList.add("active");
  event.currentTarget && event.currentTarget.classList.add("active");

  // fix nav highlight
  document.querySelectorAll(".nav-btn").forEach(b => {
    if (b.getAttribute("onclick").includes(name)) b.classList.add("active");
  });

  if (name === "admin") loadVocabList();
}

// ── Level selection ────────────────────────────────────
function selectLevel(level) {
  currentLevel = level;
  showScreen("practice");
  loadExercise(level);
}

function loadExercise(level) {
  fetch(`/api/exercise/${level}`)
    .then(r => r.json())
    .then(data => {
      targetText = data.text;
      wpmThreshold = data.wpm_threshold;
      accuracyThreshold = data.accuracy_threshold;

      const titles = {
        1: "Level 1 — Home row basics",
        2: "Level 2 — Key words",
        3: "Level 3 — Definitions",
        4: "Level 4 — Full sentences",
        5: "Level 5 — Full paragraphs"
      };
      const descs = {
        1: "Type the home row sequence shown below.",
        2: "Type each Software Engineering vocabulary word.",
        3: "Type the NESA key term definition shown below.",
        4: "Type the full exemplar sentence shown below.",
        5: "Type the complete exemplar paragraph shown below."
      };

      document.getElementById("level-title").textContent = titles[level] || `Level ${level}`;
      document.getElementById("level-desc").textContent = descs[level] || "";
      document.getElementById("live-level").textContent = `L${level}`;

      document.getElementById("start-area").classList.add("hidden");
      document.getElementById("result-area").classList.add("hidden");
      document.getElementById("exercise-area").classList.remove("hidden");

      renderTarget("");
      resetInput();
      startTime = null;
      exerciseActive = true;
    });
}

// ── Render target text with correct/incorrect highlighting ──
function renderTarget(userInput) {
  const display = document.getElementById("target-display");
  let html = "";

  for (let i = 0; i < targetText.length; i++) {
    if (i < userInput.length) {
      if (userInput[i] === targetText[i]) {
        html += `<span class="correct">${escHtml(targetText[i])}</span>`;
      } else {
        html += `<span class="incorrect">${escHtml(targetText[i])}</span>`;
      }
    } else if (i === userInput.length) {
      html += `<span class="cursor">${escHtml(targetText[i])}</span>`;
    } else {
      html += escHtml(targetText[i]);
    }
  }

  display.innerHTML = html;
}

function escHtml(ch) {
  if (ch === " ") return "&nbsp;";
  if (ch === "<") return "&lt;";
  if (ch === ">") return "&gt;";
  return ch;
}

// ── Input handling ─────────────────────────────────────
function resetInput() {
  const input = document.getElementById("user-input");
  input.value = "";
  input.focus();
  updateStats("", 0);
  document.getElementById("progress-bar").style.width = "0%";
}

document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("user-input");

  input.addEventListener("input", () => {
    if (!exerciseActive) return;

    const userInput = input.value;

    // start timer on first keystroke
    if (!startTime && userInput.length > 0) {
      startTime = Date.now();
    }

    renderTarget(userInput);

    const elapsed = startTime ? (Date.now() - startTime) / 1000 : 0;
    const wpm = calcWpm(userInput, elapsed);
    const accuracy = calcAccuracy(userInput, targetText);
    const progress = Math.min((userInput.length / targetText.length) * 100, 100);

    updateStats(wpm, accuracy);
    document.getElementById("progress-bar").style.width = progress + "%";

    // check completion
    if (userInput.length >= targetText.length) {
      finishExercise(userInput, elapsed);
    }
  });
});

// ── Calculations ───────────────────────────────────────
function calcWpm(userInput, elapsed) {
  if (elapsed <= 0) return 0;
  const wordCount = userInput.length / 5;
  return Math.round((wordCount / elapsed) * 60);
}

function calcAccuracy(userInput, target) {
  if (target.length === 0) return 100;
  let correct = 0;
  for (let i = 0; i < Math.min(userInput.length, target.length); i++) {
    if (userInput[i] === target[i]) correct++;
  }
  return Math.round((correct / target.length) * 100);
}

function updateStats(wpm, accuracy) {
  document.getElementById("live-wpm").textContent = wpm || 0;
  document.getElementById("live-accuracy").textContent = (accuracy || 100) + "%";
}

// ── Finish exercise ────────────────────────────────────
function finishExercise(userInput, elapsed) {
  exerciseActive = false;

  const wpm = calcWpm(userInput, elapsed);
  const accuracy = calcAccuracy(userInput, targetText);

  document.getElementById("exercise-area").classList.add("hidden");
  document.getElementById("result-area").classList.remove("hidden");

  document.getElementById("result-wpm").textContent = wpm;
  document.getElementById("result-accuracy").textContent = accuracy + "%";

  const passed = wpm >= wpmThreshold && accuracy >= accuracyThreshold;

  if (passed) {
    document.getElementById("result-title").textContent = "Exercise complete!";
    if (currentLevel < 5) {
      document.getElementById("result-message").textContent =
        `Great work! You hit ${wpm} WPM at ${accuracy}% accuracy. Ready for the next exercise?`;
      document.getElementById("next-btn").textContent = "Next exercise";
    } else {
      document.getElementById("result-message").textContent =
        `Outstanding! You've completed all 5 levels. You're a typing master!`;
      document.getElementById("next-btn").textContent = "Play again";
    }
  } else {
    document.getElementById("result-title").textContent = "Keep practising!";
    document.getElementById("result-message").textContent =
      `You got ${wpm} WPM at ${accuracy}% accuracy. Target: ${wpmThreshold} WPM and ${accuracyThreshold}% accuracy.`;
    document.getElementById("next-btn").textContent = "Try again";
  }
}

function nextExercise() {
  if (currentLevel < 3) {
    loadExercise(currentLevel);
  } else {
    loadExercise(currentLevel);
  }
}

function retryExercise() {
  loadExercise(currentLevel);
}

// ── Admin vocab ────────────────────────────────────────
function addVocab() {
  const topic = document.getElementById("admin-topic").value;
  const term = document.getElementById("admin-term").value.trim();
  const msg = document.getElementById("admin-message");

  if (!term) {
    msg.style.color = "#E24B4A";
    msg.textContent = "Please enter a term.";
    return;
  }

  fetch("/api/vocab", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic, term })
  })
    .then(r => r.json())
    .then(data => {
      msg.style.color = data.success ? "#1D9E75" : "#E24B4A";
      msg.textContent = data.message;
      if (data.success) {
        document.getElementById("admin-term").value = "";
        loadVocabList();
      }
    });
}

function loadVocabList() {
  fetch("/api/vocab")
    .then(r => r.json())
    .then(vocab => {
      const container = document.getElementById("vocab-list");
      container.innerHTML = "";
      for (const [topic, words] of Object.entries(vocab)) {
        const div = document.createElement("div");
        div.className = "vocab-topic";
        div.innerHTML = `
          <div class="vocab-topic-name">${topic}</div>
          <div class="vocab-chips">
            ${words.map(w => `<span class="vocab-chip">${w}</span>`).join("")}
          </div>`;
        container.appendChild(div);
      }
    });
}
