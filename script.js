// --- Category anchors: known words + semantic tags for AI ---

const CATEGORY_DATA = {
  food: {
    words: [
      "meat", "fruit", "vegetable", "bread", "cheese", "milk", "egg", "rice",
      "pasta", "chicken", "beef", "pork", "fish", "apple", "banana", "orange",
      "grape", "strawberry", "carrot", "potato", "tomato", "salad", "pizza",
      "burger", "soup", "cake", "chocolate", "ice cream"
    ],
    tags: {
      meat: ["protein", "savory"],
      chicken: ["protein", "meat"],
      beef: ["protein", "meat"],
      pork: ["protein", "meat"],
      fish: ["protein", "seafood"],
      fruit: ["sweet", "fresh"],
      apple: ["fruit", "sweet"],
      banana: ["fruit", "sweet"],
      orange: ["fruit", "citrus"],
      grape: ["fruit", "sweet"],
      strawberry: ["fruit", "sweet"],
      vegetable: ["fresh", "healthy"],
      carrot: ["vegetable", "root"],
      potato: ["vegetable", "starch"],
      tomato: ["vegetable", "fresh"],
      salad: ["fresh", "healthy"],
      bread: ["grain", "starch"],
      rice: ["grain", "starch"],
      pasta: ["grain", "starch"],
      cheese: ["dairy", "savory"],
      milk: ["dairy"],
      egg: ["protein", "breakfast"],
      pizza: ["fastfood", "savory"],
      burger: ["fastfood", "savory"],
      soup: ["warm", "savory"],
      cake: ["dessert", "sweet"],
      "ice cream": ["dessert", "sweet", "cold"],
      chocolate: ["dessert", "sweet"]
    }
  },
  animals: {
    words: [
      "cat", "dog", "lion", "tiger", "bear", "wolf", "fox", "rabbit", "horse",
      "cow", "sheep", "goat", "elephant", "giraffe", "zebra", "monkey", "mouse",
      "rat", "eagle", "hawk", "owl", "shark", "whale", "dolphin", "fish",
      "snake", "lizard", "frog", "bird"
    ],
    tags: {
      cat: ["pet", "mammal"],
      dog: ["pet", "mammal"],
      rabbit: ["pet", "mammal"],
      horse: ["farm", "mammal"],
      cow: ["farm", "mammal"],
      sheep: ["farm", "mammal"],
      goat: ["farm", "mammal"],
      lion: ["wild", "predator"],
      tiger: ["wild", "predator"],
      bear: ["wild", "mammal"],
      wolf: ["wild", "predator"],
      fox: ["wild", "mammal"],
      elephant: ["wild", "large"],
      giraffe: ["wild", "large"],
      zebra: ["wild"],
      monkey: ["wild"],
      mouse: ["small"],
      rat: ["small"],
      eagle: ["bird", "predator"],
      hawk: ["bird", "predator"],
      owl: ["bird", "night"],
      bird: ["bird"],
      shark: ["sea", "predator"],
      whale: ["sea", "large"],
      dolphin: ["sea"],
      fish: ["sea"],
      snake: ["reptile"],
      lizard: ["reptile"],
      frog: ["amphibian"]
    }
  },
  countries: {
    words: [
      "usa", "canada", "mexico", "brazil", "argentina", "uk", "france", "germany",
      "italy", "spain", "portugal", "norway", "sweden", "finland", "russia",
      "china", "japan", "south korea", "india", "australia", "new zealand",
      "egypt", "south africa", "nigeria", "kenya", "turkey", "saudi arabia"
    ],
    tags: {
      usa: ["north america", "english"],
      canada: ["north america", "english", "french"],
      mexico: ["north america", "spanish"],
      brazil: ["south america", "portuguese"],
      argentina: ["south america", "spanish"],
      uk: ["europe", "english"],
      france: ["europe", "french"],
      germany: ["europe", "german"],
      italy: ["europe", "italian"],
      spain: ["europe", "spanish"],
      portugal: ["europe", "portuguese"],
      norway: ["europe", "nordic"],
      sweden: ["europe", "nordic"],
      finland: ["europe", "nordic"],
      russia: ["europe", "asia"],
      china: ["asia"],
      japan: ["asia"],
      "south korea": ["asia"],
      india: ["asia"],
      australia: ["oceania", "english"],
      "new zealand": ["oceania", "english"],
      egypt: ["africa"],
      "south africa": ["africa", "english"],
      nigeria: ["africa"],
      kenya: ["africa"],
      turkey: ["europe", "asia"],
      "saudi arabia": ["asia"]
    }
  }
};

// Small generic word pool for autocomplete if you want to expand later
const COMMON_WORDS = [
  "water", "sugar", "salt", "coffee", "tea", "sandwich", "cookie",
  "lion", "turtle", "penguin", "parrot",
  "london", "paris", "tokyo"
];

// --- Game state ---

let currentCategoryKey = "food";
let turnCount = 0;
let isActive = false;
let usedWords = new Set();
let playerHistory = [];
let aiHistory = [];

// --- DOM ---

const categorySelect = document.getElementById("categorySelect");
const newRoundBtn = document.getElementById("newRoundBtn");
const turnCountSpan = document.getElementById("turnCount");
const gameStateSpan = document.getElementById("gameState");
const historyDiv = document.getElementById("history");
const playerInput = document.getElementById("playerInput");
const submitWordBtn = document.getElementById("submitWordBtn");
const autocompleteDiv = document.getElementById("autocomplete");

// autocomplete state
let autocompleteItems = [];
let autocompleteActiveIndex = -1;

// --- Utility functions ---

function normalizeWord(w) {
  return w.trim().toLowerCase();
}

function getCategoryData() {
  return CATEGORY_DATA[currentCategoryKey];
}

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

  const left = document.createElement("div");
  const right = document.createElement("div");

  const pLabel = document.createElement("span");
  pLabel.className = "turn-label";
  pLabel.textContent = "You:";
  const pWord = document.createElement("span");
  pWord.className = "word-pill player";
  pWord.textContent = playerWord;

  const aLabel = document.createElement("span");
  aLabel.className = "turn-label";
  aLabel.textContent = "AI:";
  const aWord = document.createElement("span");
  aWord.className = "word-pill ai";
  aWord.textContent = aiWord;

  left.appendChild(pLabel);
  left.appendChild(pWord);
  right.appendChild(aLabel);
  right.appendChild(aWord);

  row.appendChild(left);
  row.appendChild(right);

  historyDiv.appendChild(row);
  historyDiv.scrollTop = historyDiv.scrollHeight;
}

function endRound(message) {
  isActive = false;
  gameStateSpan.textContent = message;
  playerInput.disabled = true;
  submitWordBtn.disabled = true;
  hideAutocomplete();
}

// --- Similarity helpers ---

function getTagsForWord(cat, word) {
  const tags = cat.tags[word];
  return tags || [];
}

function tagSimilarity(cat, w1, w2) {
  const t1 = new Set(getTagsForWord(cat, w1));
  const t2 = new Set(getTagsForWord(cat, w2));
  if (t1.size === 0 || t2.size === 0) return 0;
  let inter = 0;
  for (const tag of t1) {
    if (t2.has(tag)) inter++;
  }
  return inter / Math.max(t1.size, t2.size);
}

function diceSimilarity(a, b) {
  a = a.toLowerCase();
  b = b.toLowerCase();
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const bigrams = (str) => {
    const s = [];
    for (let i = 0; i < str.length - 1; i++) {
      s.push(str.slice(i, i + 2));
    }
    return s;
  };
  const aB = bigrams(a);
  const bB = bigrams(b);
  const setB = new Map();
  for (const bg of bB) {
    setB.set(bg, (setB.get(bg) || 0) + 1);
  }
  let inter = 0;
  for (const bg of aB) {
    const count = setB.get(bg) || 0;
    if (count > 0) {
      inter++;
      setB.set(bg, count - 1);
    }
  }
  return (2 * inter) / (aB.length + bB.length);
}

function surfaceSimilarity(w1, w2) {
  let score = diceSimilarity(w1, w2);
  if (w1[0] === w2[0]) score += 0.1;
  return Math.min(score, 1);
}

// If one or both words are unknown, approximate via surface similarity.
// If both are known, blend tags + surface.
function semanticSimilarity(cat, w1, w2) {
  const known1 = getTagsForWord(cat, w1).length > 0;
  const known2 = getTagsForWord(cat, w2).length > 0;
  const surf = surfaceSimilarity(w1, w2);
  if (known1 && known2) {
    const tagSim = tagSimilarity(cat, w1, w2);
    return 0.7 * tagSim + 0.3 * surf;
  }
  return surf;
}

// --- Expert AI ---

/**
 * Expert AI:
 * - Accepts any player word.
 * - Uses known category anchors as its internal vocabulary.
 * - Scores candidates by:
 *   - Similarity to your last word (strong).
 *   - Similarity to your recent words (trend).
 *   - Avoiding repeats.
 * - Sometimes directly jumps to your last word to force a match.
 */
function chooseExpertAIWord(playerWord) {
  const cat = getCategoryData();
  const candidates = [...cat.words]; // internal vocab
  const normPlayer = normalizeWord(playerWord);

  // If your last word hasn't been used by AI yet, sometimes snap to it.
  if (!usedWords.has(normPlayer)) {
    const lastTwo = playerHistory.slice(-2);
    const repeatedRegion =
      lastTwo.length === 2 &&
      semanticSimilarity(cat, lastTwo[0], lastTwo[1]) > 0.6;
    const randomNudge = Math.random() < 0.25;
    if (repeatedRegion || randomNudge) {
      return normPlayer; // AI says exactly your word to try to match
    }
  }

  let bestWord = null;
  let bestScore = -Infinity;

  for (const w of candidates) {
    const norm = normalizeWord(w);
    if (usedWords.has(norm)) continue;

    let score = 0;

    // Strong: similarity to your last word
    score += 2.0 * semanticSimilarity(cat, normPlayer, norm);

    // Trend: similarity to your previous words
    for (let i = 0; i < playerHistory.length; i++) {
      const pw = playerHistory[i];
      const weight = 0.6 * (i + 1) / playerHistory.length;
      score += weight * semanticSimilarity(cat, pw, norm);
    }

    // Avoid clustering around its own last word too much
    const aiLast = aiHistory[aiHistory.length - 1];
    if (aiLast) {
      score -= 0.4 * semanticSimilarity(cat, aiLast, norm);
    }

    // Slight bias toward "central" words (more tags)
    const tagCount = getTagsForWord(cat, norm).length;
    score += 0.05 * tagCount;

    if (score > bestScore) {
      bestScore = score;
      bestWord = norm;
    }
  }

  if (!bestWord) {
    // Fallback: any unused candidate
    const remaining = candidates.filter(w => !usedWords.has(normalizeWord(w)));
    if (remaining.length === 0) return normPlayer;
    bestWord = normalizeWord(
      remaining[Math.floor(Math.random() * remaining.length)]
    );
  }

  return bestWord;
}

// --- Autocomplete ---

function buildSuggestionPool() {
  const cat = getCategoryData();
  const pool = new Set([...cat.words, ...COMMON_WORDS]);
  return Array.from(pool);
}

function computeSuggestionScore(input, candidate) {
  const normInput = normalizeWord(input);
  const normCand = normalizeWord(candidate);
  if (!normInput) return 0;

  let score = 0;

  // Prefix bonus
  if (normCand.startsWith(normInput)) {
    score += 1.0;
  }

  // Surface similarity
  score += 0.8 * diceSimilarity(normInput, normCand);

  return score;
}

function updateAutocomplete() {
  const value = playerInput.value;
  const norm = normalizeWord(value);
  if (norm.length < 2 || !isActive) {
    hideAutocomplete();
    return;
  }

  const pool = buildSuggestionPool();
  const scored = pool
    .map(word => ({
      word,
      score: computeSuggestionScore(norm, word)
    }))
    .filter(item => item.score > 0.2);

  scored.sort((a, b) => b.score - a.score);

  autocompleteItems = scored.slice(0, 6).map(item => item.word);
  renderAutocomplete();
}

function renderAutocomplete() {
  autocompleteDiv.innerHTML = "";
  autocompleteActiveIndex = -1;

  if (autocompleteItems.length === 0) {
    hideAutocomplete();
    return;
  }

  autocompleteItems.forEach((word, index) => {
    const item = document.createElement("div");
    item.className = "autocomplete-item";
    item.textContent = word;
    item.addEventListener("mousedown", (e) => {
      e.preventDefault();
      applyAutocompleteSelection(index);
    });
    autocompleteDiv.appendChild(item);
  });

  autocompleteDiv.style.display = "block";
}

function hideAutocomplete() {
  autocompleteDiv.style.display = "none";
  autocompleteItems = [];
  autocompleteActiveIndex = -1;
}

function applyAutocompleteSelection(index) {
  if (index < 0 || index >= autocompleteItems.length) return;
  const word = autocompleteItems[index];
  playerInput.value = word;
  hideAutocomplete();
  playerInput.focus();
}

function moveAutocompleteSelection(delta) {
  if (autocompleteItems.length === 0) return;
  autocompleteActiveIndex += delta;
  if (autocompleteActiveIndex < 0) autocompleteActiveIndex = autocompleteItems.length - 1;
  if (autocompleteActiveIndex >= autocompleteItems.length) autocompleteActiveIndex = 0;

  const children = Array.from(autocompleteDiv.children);
  children.forEach((el, idx) => {
    el.classList.toggle("active", idx === autocompleteActiveIndex);
  });
}

// --- Game flow ---

function handleSubmitWord() {
  if (!isActive) return;

  const raw = playerInput.value;
  const word = normalizeWord(raw);
  if (!word) return;

  if (usedWords.has(word)) {
    gameStateSpan.textContent = "That word was already used. Try a different one.";
    return;
  }

  // Player move (any word allowed)
  usedWords.add(word);
  playerHistory.push(word);

  // AI move
  const aiWord = chooseExpertAIWord(word);
  usedWords.add(aiWord);
  aiHistory.push(aiWord);

  turnCount++;
  turnCountSpan.textContent = String(turnCount);

  const isMatch = word === aiWord;
  appendTurnRow(word, aiWord, isMatch);

  if (isMatch) {
    endRound(`Match on "${word}" in ${turnCount} turn${turnCount === 1 ? "" : "s"}!`);
  } else {
    gameStateSpan.textContent = "No match yet. Try to think where the AI is heading.";
  }

  playerInput.value = "";
  hideAutocomplete();
  playerInput.focus();
}

// --- Event listeners ---

categorySelect.addEventListener("change", () => {
  currentCategoryKey = categorySelect.value;
  endRound("Category changed. Start a new round.");
});

newRoundBtn.addEventListener("click", resetRound);
submitWordBtn.addEventListener("click", handleSubmitWord);

playerInput.addEventListener("input", () => {
  updateAutocomplete();
});

playerInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    if (autocompleteDiv.style.display === "block" && autocompleteActiveIndex >= 0) {
      e.preventDefault();
      applyAutocompleteSelection(autocompleteActiveIndex);
    } else {
      handleSubmitWord();
    }
  } else if (e.key === "ArrowDown") {
    if (autocompleteDiv.style.display === "block") {
      e.preventDefault();
      moveAutocompleteSelection(1);
    }
  } else if (e.key === "ArrowUp") {
    if (autocompleteDiv.style.display === "block") {
      e.preventDefault();
      moveAutocompleteSelection(-1);
    }
  } else if (e.key === "Escape") {
    hideAutocomplete();
  }
});

playerInput.addEventListener("blur", () => {
  // slight delay so click on suggestion still registers
  setTimeout(() => hideAutocomplete(), 120);
});

// Initial state
playerInput.disabled = true;
submitWordBtn.disabled = true;
