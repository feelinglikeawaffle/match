// --- Category vocab + lightweight "semantic tags" for expert AI ---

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

// --- Utility functions ---

function normalizeWord(w) {
  return w.trim().toLowerCase();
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
}

// --- Expert AI core ---

function getCategoryData() {
  return CATEGORY_DATA[currentCategoryKey];
}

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

function surfaceSimilarity(w1, w2) {
  if (!w1 || !w2) return 0;
  if (w1[0] === w2[0]) return 0.25;
  const shorter = w1.length < w2.length ? w1 : w2;
  if (shorter.length >= 3 && w1.includes(shorter.slice(0, 3))) return 0.25;
  return 0;
}

/**
 * Expert AI:
 * - Maintains a belief over all words in the category.
 * - Scores candidates by:
 *   - Similarity to your last word (strong weight).
 *   - Similarity to your previous words (weaker).
 *   - Avoiding words it already used.
 *   - Avoiding words you already used (unless trying to match).
 * - Occasionally "jumps" directly onto your last word if it thinks
 *   you're about to repeat it.
 */
function chooseExpertAIWord(playerWord) {
  const cat = getCategoryData();
  const candidates = cat.words;

  const normPlayer = normalizeWord(playerWord);

  // If your word is in vocab and not used, sometimes snap to it immediately.
  if (!usedWords.has(normPlayer) && candidates.includes(normPlayer)) {
    // If you've repeated similar region, AI predicts direct match.
    const lastTwo = playerHistory.slice(-2);
    if (lastTwo.length === 2 && lastTwo[0] === lastTwo[1]) {
      return normPlayer;
    }
  }

  let bestWord = null;
  let bestScore = -Infinity;

  for (const w of candidates) {
    const norm = normalizeWord(w);
    if (usedWords.has(norm)) continue; // avoid repeats

    let score = 0;

    // Strong weight: similarity to your last word
    score += 2.0 * tagSimilarity(cat, normPlayer, norm);
    score += 1.0 * surfaceSimilarity(normPlayer, norm);

    // Weaker: similarity to your previous words (trend following)
    for (let i = 0; i < playerHistory.length; i++) {
      const pw = playerHistory[i];
      const weight = 0.6 * (i + 1) / playerHistory.length; // later words matter more
      score += weight * tagSimilarity(cat, pw, norm);
    }

    // Avoid clustering too close to its own last word to keep moving toward you
    const aiLast = aiHistory[aiHistory.length - 1];
    if (aiLast) {
      score -= 0.4 * tagSimilarity(cat, aiLast, norm);
    }

    // Small bias toward "central" words (more tags = more general)
    const tagCount = getTagsForWord(cat, norm).length;
    score += 0.05 * tagCount;

    if (score > bestScore) {
      bestScore = score;
      bestWord = norm;
    }
  }

  // Fallback: if everything was filtered, pick any unused candidate
  if (!bestWord) {
    const remaining = candidates.filter(w => !usedWords.has(normalizeWord(w)));
    if (remaining.length === 0) return candidates[0];
    bestWord = normalizeWord(remaining[Math.floor(Math.random() * remaining.length)]);
  }

  return bestWord;
}

// --- Event handlers ---

function handleSubmitWord() {
  if (!isActive) return;

  const raw = playerInput.value;
  const word = normalizeWord(raw);
  if (!word) return;

  const cat = getCategoryData();
  if (!cat.words.includes(word)) {
    gameStateSpan.textContent = "That word isn't in my vocab for this category (prototype limitation). Try another.";
    return;
  }

  if (usedWords.has(word)) {
    gameStateSpan.textContent = "That word was already used. Try a different one.";
    return;
  }

  // Player move
  usedWords.add(word);
  playerHistory.push(word);

  // AI move (expert)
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
    gameStateSpan.textContent = "No match yet. Think where the AI is heading.";
  }

  playerInput.value = "";
  playerInput.focus();
}

categorySelect.addEventListener("change", () => {
  currentCategoryKey = categorySelect.value;
  endRound("Category changed. Start a new round.");
});

newRoundBtn.addEventListener("click", resetRound);
submitWordBtn.addEventListener("click", handleSubmitWord);
playerInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    handleSubmitWord();
  }
});

// Initial state
gameStateSpan.textContent = "Pick a category and start a new round.";
playerInput.disabled = true;
submitWordBtn.disabled = true;
