/********************************************************************
 * WORD CONVERGENCE — HUMAN‑LIKE AI
 * Nigel Edition
 *
 * This AI:
 *  - Tracks semantic vectors for every word (even unknown ones)
 *  - Predicts the player's NEXT word (not current)
 *  - Moves toward the predicted intersection
 *  - Tracks trajectory of both players
 *  - Behaves like a human trying to converge
 ********************************************************************/

// ---------------------------------------------------------------
// CATEGORY KNOWLEDGE (anchors for meaning-space)
// ---------------------------------------------------------------

const CATEGORY_DATA = {
  food: {
    anchors: {
      protein: ["meat", "chicken", "beef", "pork", "fish", "egg"],
      fruit: ["apple", "banana", "orange", "grape", "strawberry"],
      vegetable: ["carrot", "potato", "tomato", "salad"],
      grain: ["bread", "rice", "pasta"],
      dairy: ["milk", "cheese"],
      dessert: ["cake", "chocolate", "ice cream"],
      fastfood: ["pizza", "burger"],
    }
  },

  animals: {
    anchors: {
      pet: ["cat", "dog", "rabbit"],
      farm: ["cow", "sheep", "goat", "horse"],
      predator: ["lion", "tiger", "wolf", "hawk", "eagle"],
      sea: ["shark", "whale", "dolphin", "fish"],
      reptile: ["snake", "lizard"],
      bird: ["bird", "owl"],
    }
  },

  countries: {
    anchors: {
      europe: ["france", "germany", "italy", "spain", "uk"],
      asia: ["china", "japan", "india", "south korea"],
      africa: ["egypt", "nigeria", "kenya", "south africa"],
      americas: ["usa", "canada", "mexico", "brazil", "argentina"],
      oceania: ["australia", "new zealand"],
    }
  }
};

// ---------------------------------------------------------------
// GAME STATE
// ---------------------------------------------------------------

let currentCategoryKey = "food";
let turnCount = 0;
let isActive = false;

let usedWords = new Set();
let playerHistory = [];
let aiHistory = [];

// DOM
const categorySelect = document.getElementById("categorySelect");
const newRoundBtn = document.getElementById("newRoundBtn");
const turnCountSpan = document.getElementById("turnCount");
const gameStateSpan = document.getElementById("gameState");
const historyDiv = document.getElementById("history");
const playerInput = document.getElementById("playerInput");
const submitWordBtn = document.getElementById("submitWordBtn");
const autocompleteDiv = document.getElementById("autocomplete");

// ---------------------------------------------------------------
// UTILS
// ---------------------------------------------------------------

const normalize = w => w.trim().toLowerCase();

function resetRound() {
  turnCount = 0;
  isActive = true;
  usedWords = new Set();
  playerHistory = [];
  aiHistory = [];
  historyDiv.innerHTML = "";
  turnCountSpan.textContent = "0";
  gameStateSpan.textContent = "Round started. Your move.";
  playerInput.value = "";
  playerInput.disabled = false;
  submitWordBtn.disabled = false;
  hideAutocomplete();
  playerInput.focus();
}

function appendTurnRow(playerWord, aiWord, isMatch) {
  const row = document.createElement("div");
  row.className = "turn-row" + (isMatch ? " match" : "");

  row.innerHTML = `
    <div>
      <span class="turn-label">You:</span>
      <span class="word-pill player">${playerWord}</span>
    </div>
    <div>
      <span class="turn-label">AI:</span>
      <span class="word-pill ai">${aiWord}</span>
    </div>
  `;

  historyDiv.appendChild(row);
  historyDiv.scrollTop = historyDiv.scrollHeight;
}

function endRound(msg) {
  isActive = false;
  gameStateSpan.textContent = msg;
  playerInput.disabled = true;
  submitWordBtn.disabled = true;
  hideAutocomplete();
}

// ---------------------------------------------------------------
// SEMANTIC VECTOR ENGINE
// ---------------------------------------------------------------

/**
 * Convert a word into a semantic vector.
 * Known words → average of anchor vectors.
 * Unknown words → fuzzy match to anchors + spelling similarity.
 */
function getWordVector(word, category) {
  const anchors = CATEGORY_DATA[category].anchors;
  const vec = {};

  // Initialize all dimensions
  for (const dim in anchors) vec[dim] = 0;

  // If word is known in any anchor group
  let found = false;
  for (const dim in anchors) {
    if (anchors[dim].includes(word)) {
      vec[dim] = 1;
      found = true;
    }
  }

  if (found) return vec;

  // Unknown word → fuzzy match to anchor words
  for (const dim in anchors) {
    let best = 0;
    for (const anchor of anchors[dim]) {
      best = Math.max(best, dice(word, anchor));
    }
    vec[dim] = best * 0.8; // soften unknowns
  }

  return vec;
}

/** Dice similarity for fuzzy matching */
function dice(a, b) {
  a = a.toLowerCase();
  b = b.toLowerCase();
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;

  const bigrams = s => {
    const arr = [];
    for (let i = 0; i < s.length - 1; i++) arr.push(s.slice(i, i + 2));
    return arr;
  };

  const A = bigrams(a);
  const B = bigrams(b);
  let matches = 0;

  const map = {};
  for (const bg of B) map[bg] = (map[bg] || 0) + 1;

  for (const bg of A) {
    if (map[bg]) {
      matches++;
      map[bg]--;
    }
  }

  return (2 * matches) / (A.length + B.length);
}

/** Vector similarity */
function dot(a, b) {
  let s = 0;
  for (const k in a) s += a[k] * b[k];
  return s;
}

/********************************************************************
 * TRUE CONVERGENCE AI — reacts only to history, not prediction
 ********************************************************************/

function chooseAIWord(playerWord) {
  const category = currentCategoryKey;
  const anchors = CATEGORY_DATA[category].anchors;

  const playerVec = getWordVector(playerWord, category);

  // If AI has a previous word, compute midpoint
  let aiVec = null;
  if (aiHistory.length > 0) {
    const lastAI = aiHistory[aiHistory.length - 1];
    aiVec = getWordVector(lastAI, category);
  }

  // If no AI history, just pick something near the player's word
  if (!aiVec) {
    return pickClosestAnchor(playerVec, category);
  }

  // Compute midpoint vector (the "meeting point")
  const midpoint = {};
  for (const dim in playerVec) {
    midpoint[dim] = (playerVec[dim] + aiVec[dim]) / 2;
  }

  // AI chooses the anchor word closest to the midpoint
  return pickClosestAnchor(midpoint, category);
}

/********************************************************************
 * Helper: pick the anchor word closest to a target vector
 ********************************************************************/
function pickClosestAnchor(targetVec, category) {
  const anchors = CATEGORY_DATA[category].anchors;
  const allWords = Object.values(anchors).flat();

  let bestWord = null;
  let bestScore = -Infinity;

  for (const w of allWords) {
    const norm = normalize(w);
    if (usedWords.has(norm)) continue;

    const vec = getWordVector(norm, category);
    const score = dot(vec, targetVec);

    if (score > bestScore) {
      bestScore = score;
      bestWord = norm;
    }
  }

  // fallback
  return bestWord || Object.values(anchors).flat()[0];
}


// ---------------------------------------------------------------
// AUTOCOMPLETE (unchanged)
// ---------------------------------------------------------------

function hideAutocomplete() {
  autocompleteDiv.style.display = "none";
}

function updateAutocomplete() {
  const value = normalize(playerInput.value);
  if (value.length < 2) return hideAutocomplete();

  const anchors = CATEGORY_DATA[currentCategoryKey].anchors;
  const pool = Object.values(anchors).flat();

  const matches = pool
    .map(w => ({ w, score: dice(value, w) }))
    .filter(x => x.score > 0.3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  if (matches.length === 0) return hideAutocomplete();

  autocompleteDiv.innerHTML = "";
  matches.forEach(m => {
    const item = document.createElement("div");
    item.className = "autocomplete-item";
    item.textContent = m.w;
    item.onclick = () => {
      playerInput.value = m.w;
      hideAutocomplete();
    };
    autocompleteDiv.appendChild(item);
  });

  autocompleteDiv.style.display = "block";
}

// ---------------------------------------------------------------
// GAME FLOW
// ---------------------------------------------------------------

function handleSubmitWord() {
  if (!isActive) return;

  const raw = playerInput.value;
  const word = normalize(raw);
  if (!word) return;

  if (usedWords.has(word)) {
    gameStateSpan.textContent = "That word was already used.";
    return;
  }

  usedWords.add(word);
  playerHistory.push(word);

  const aiWord = chooseAIWord(word);
  usedWords.add(aiWord);
  aiHistory.push(aiWord);

  turnCount++;
  turnCountSpan.textContent = turnCount;

  const match = word === aiWord;
  appendTurnRow(word, aiWord, match);

  if (match) {
    endRound(`Match on "${word}" in ${turnCount} turns!`);
  } else {
    gameStateSpan.textContent = "No match yet. Think where the AI is heading.";
  }

  playerInput.value = "";
  hideAutocomplete();
  playerInput.focus();
}

// ---------------------------------------------------------------
// EVENTS
// ---------------------------------------------------------------

categorySelect.onchange = () => {
  currentCategoryKey = categorySelect.value;
  endRound("Category changed. Start a new round.");
};

newRoundBtn.onclick = resetRound;
submitWordBtn.onclick = handleSubmitWord;

playerInput.oninput = updateAutocomplete;

playerInput.onkeydown = e => {
  if (e.key === "Enter") handleSubmitWord();
};

// initial state
playerInput.disabled = true;
submitWordBtn.disabled = true;
