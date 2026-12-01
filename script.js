const resultEl = document.getElementById("result");
const historyEl = document.getElementById("history");

const SYMBOLS = { "+": "+", "-": "\u2212", "*": "\u00d7", "/": "\u00f7" };

let current = "0";      // number being typed (string)
let previous = null;    // stored left-hand number (string)
let operator = null;    // pending operator
let justEvaluated = false;
let hasError = false;
let awaitingSecond = false; // true right after an operator is chosen

// ---- Display ----
function format(str) {
  if (str === "Error") return str;
  const [int, dec] = str.split(".");
  const sign = int.startsWith("-") ? "-" : "";
  const digits = int.replace("-", "");
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return sign + grouped + (dec !== undefined ? "." + dec : "");
}

function render() {
  resultEl.textContent = format(current);
  resultEl.classList.toggle("error", hasError);
  resultEl.classList.toggle("small", current.length > 11 && !hasError);
  historyEl.textContent = previous !== null && operator
    ? `${format(previous)} ${SYMBOLS[operator]}`
    : "";
}

// ---- Math ----
function calculate(a, b, op) {
  const x = parseFloat(a), y = parseFloat(b);
  let r;
  switch (op) {
    case "+": r = x + y; break;
    case "-": r = x - y; break;
    case "*": r = x * y; break;
    case "/":
      if (y === 0) return "Error";
      r = x / y; break;
    default: return b;
  }
  // Trim floating point noise (0.1 + 0.2 => 0.3)
  r = parseFloat(r.toPrecision(12));
  return String(r);
}

// ---- Actions ----
function inputNumber(n) {
  if (hasError) clearAll();
  if (awaitingSecond) { current = "0"; awaitingSecond = false; }
  if (justEvaluated) { current = "0"; justEvaluated = false; }
  if (current === "0") current = n;
  else if (current.replace(/[-.]/g, "").length < 14) current += n;
  render();
}

function inputDecimal() {
  if (hasError) clearAll();
  if (awaitingSecond) { current = "0"; awaitingSecond = false; }
  if (justEvaluated) { current = "0"; justEvaluated = false; }
  if (!current.includes(".")) current += ".";
  render();
}

function chooseOperator(op) {
  if (hasError) return;
  if (operator && !justEvaluated && previous !== null && current !== "") {
    // Chain: 2 + 3 + ... computes 2 + 3 first
    if (!awaitingSecond) {
      const res = calculate(previous, current, operator);
      if (res === "Error") return showError();
      previous = res;
    }
  } else {
    previous = current;
  }
  operator = op;
  justEvaluated = false;
  awaitingSecond = true;
  current = previous;
  render();
  highlightOperator(op);
}


function highlightOperator(op) {
  document.querySelectorAll(".op").forEach((b) => b.classList.toggle("active", b.dataset.op === op));
}

function equals() {
  if (hasError || operator === null || previous === null) return;
  const left = previous;
  const right = current;
  const res = calculate(left, right, operator);
  if (res === "Error") return showError();
  historyEl.textContent = `${format(left)} ${SYMBOLS[operator]} ${format(right)} =`;
  current = res;
  previous = null;
  operator = null;
  justEvaluated = true;
  awaitingSecond = false;
  highlightOperator(null);
  resultEl.textContent = format(current);
  resultEl.classList.toggle("small", current.length > 11);
}

function showError() {
  current = "Error";
  hasError = true;
  previous = null;
  operator = null;
  awaitingSecond = false;
  highlightOperator(null);
  render();
}

function clearAll() {
  current = "0"; previous = null; operator = null;
  justEvaluated = false; hasError = false; awaitingSecond = false;
  highlightOperator(null);
  render();
}

function deleteDigit() {
  if (hasError) return clearAll();
  if (justEvaluated || awaitingSecond) return;
  current = current.length > 1 && !(current.length === 2 && current.startsWith("-"))
    ? current.slice(0, -1)
    : "0";
  render();
}

function percent() {
  if (hasError) return;
  current = String(parseFloat((parseFloat(current) / 100).toPrecision(12)));
  render();
}

function toggleSign() {
  if (hasError || current === "0") return;
  current = current.startsWith("-") ? current.slice(1) : "-" + current;
  render();
}

// ---- Button clicks ----
document.querySelector(".keys").addEventListener("click", (e) => {
  const btn = e.target.closest(".key");
  if (!btn) return;
  if (btn.dataset.num !== undefined) inputNumber(btn.dataset.num);
  else if (btn.dataset.op) chooseOperator(btn.dataset.op);
  else {
    switch (btn.dataset.action) {
      case "clear": clearAll(); break;
      case "delete": deleteDigit(); break;
      case "percent": percent(); break;
      case "sign": toggleSign(); break;
      case "decimal": inputDecimal(); break;
      case "equals": equals(); break;
    }
  }
});

// ---- Keyboard support ----
function flash(selector) {
  const btn = document.querySelector(selector);
  if (!btn) return;
  btn.classList.add("pressed");
  setTimeout(() => btn.classList.remove("pressed"), 120);
}

document.addEventListener("keydown", (e) => {
  const k = e.key;
  if (k >= "0" && k <= "9") { inputNumber(k); flash(`[data-num="${k}"]`); }
  else if (["+", "-", "*", "/"].includes(k)) { e.preventDefault(); chooseOperator(k); flash(`[data-op="${CSS.escape(k)}"]`); }
  else if (k === "." || k === ",") { inputDecimal(); flash('[data-action="decimal"]'); }
  else if (k === "Enter" || k === "=") { e.preventDefault(); equals(); flash('[data-action="equals"]'); }
  else if (k === "Backspace") { deleteDigit(); flash('[data-action="delete"]'); }
  else if (k === "Escape" || k.toLowerCase() === "c") { clearAll(); flash('[data-action="clear"]'); }
  else if (k === "%") { percent(); flash('[data-action="percent"]'); }
});

render();