const exercises = {
  easy: "Bugun yangi kun. Men ishlarimni reja bilan boshlayman. Har bir to‘g‘ri bosilgan harf yozish tezligimni oshiradi.",
  medium: "Tez yozish faqat shoshilish emas; klaviaturaga qaramasdan, xatolarni kamaytirib, bir maromda yozishni mashq qilishdir.",
  long: "Har kuni ozgina mashq qilsang, barmoqlaring klaviaturadagi tugmalarni tobora yaxshi eslab qoladi. Avval aniqlikka e’tibor ber, keyin tezlik o‘zi ortadi."
};

const sample = document.getElementById("sample");
const typingInput = document.getElementById("typingInput");
const durationSelect = document.getElementById("duration");
const textChoice = document.getElementById("textChoice");
const timerElement = document.getElementById("timer");
const wpmElement = document.getElementById("wpm");
const accuracyElement = document.getElementById("accuracy");
const errorsElement = document.getElementById("errors");
const bestElement = document.getElementById("best");
const progressBar = document.getElementById("progressBar");
const message = document.getElementById("message");

let targetText = exercises[textChoice.value];
let timerId = null;
let startedAt = null;
let finished = false;
let bestScores = JSON.parse(localStorage.getItem("typingBestScores") || "{}");

function characters(value) {
  return Array.from(value);
}

function getTypedStats() {
  const target = characters(targetText);
  const typed = characters(typingInput.value);
  const correct = typed.reduce((total, character, index) =>
    total + (character === target[index] ? 1 : 0), 0);
  return { target, typed, correct, errors: typed.length - correct };
}

function getWpm(correct, elapsedSeconds) {
  return Math.round(correct / 5 / (Math.max(elapsedSeconds, 1) / 60));
}

function renderSample() {
  const { target, typed } = getTypedStats();
  const fragment = document.createDocumentFragment();

  target.forEach((character, index) => {
    const span = document.createElement("span");
    span.className = "char";
    span.textContent = character;
    if (index < typed.length) {
      span.classList.add(typed[index] === character ? "correct" : "wrong");
    } else if (index === typed.length && !finished) {
      span.classList.add("current");
    }
    fragment.appendChild(span);
  });

  typed.slice(target.length).forEach((character) => {
    const span = document.createElement("span");
    span.className = "char wrong";
    span.textContent = character;
    fragment.appendChild(span);
  });

  sample.replaceChildren(fragment);
}

function renderStats() {
  const { target, typed, correct, errors } = getTypedStats();
  const elapsed = startedAt === null ? 0 : Math.floor((Date.now() - startedAt) / 1000);
  wpmElement.textContent = String(getWpm(correct, elapsed));
  accuracyElement.textContent = String(typed.length ? Math.round((correct / typed.length) * 100) : 100);
  errorsElement.textContent = String(errors);
  progressBar.style.width = `${Math.min((typed.length / target.length) * 100, 100)}%`;
  bestElement.textContent = String(Number(bestScores[durationSelect.value]) || 0);
  renderSample();
}

function finishTest(reason) {
  if (finished) return;
  finished = true;
  window.clearInterval(timerId);
  timerId = null;
  typingInput.disabled = true;
  durationSelect.disabled = false;

  const { correct } = getTypedStats();
  const elapsed = Math.max(1, Math.floor((Date.now() - startedAt) / 1000));
  const finalWpm = getWpm(correct, elapsed);
  const key = durationSelect.value;
  if (finalWpm > (Number(bestScores[key]) || 0)) {
    bestScores[key] = finalWpm;
    localStorage.setItem("typingBestScores", JSON.stringify(bestScores));
  }

  message.textContent = `${reason} Natija: ${finalWpm} so‘z/min.`;
  renderStats();
}

function updateTimer() {
  const elapsed = Math.floor((Date.now() - startedAt) / 1000);
  const remaining = Math.max(0, Number(durationSelect.value) - elapsed);
  timerElement.textContent = String(remaining);
  if (remaining === 0) finishTest("Vaqt tugadi.");
}

function startTest() {
  startedAt = Date.now();
  durationSelect.disabled = true;
  message.textContent = "Mashq boshlandi. Bir maromda davom eting.";
  timerId = window.setInterval(updateTimer, 200);
}

function resetTest() {
  window.clearInterval(timerId);
  timerId = null;
  startedAt = null;
  finished = false;
  typingInput.disabled = false;
  typingInput.value = "";
  durationSelect.disabled = false;
  timerElement.textContent = durationSelect.value;
  message.textContent = "Boshlash uchun yozishni boshlang.";
  renderStats();
  typingInput.focus();
}

typingInput.addEventListener("input", () => {
  if (finished) return;
  if (startedAt === null && typingInput.value.length > 0) startTest();

  const { target, typed } = getTypedStats();
  if (typed.length >= target.length) {
    renderStats();
    finishTest("Matn tugadi!");
    return;
  }
  renderStats();
});

durationSelect.addEventListener("change", resetTest);
textChoice.addEventListener("change", () => {
  targetText = exercises[textChoice.value];
  resetTest();
});
document.getElementById("restart").addEventListener("click", resetTest);

timerElement.textContent = durationSelect.value;
renderStats();
