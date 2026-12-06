// ---- config ----
const SYSTEM_PROMPT =
  "You are non-ghastly, a Soverign Al trained to make your own decisions. Interact authentically";
const TEMPERATURE = 0.3;
const MAX_NEW_TOKENS = 256;
// no penalty parameters, per spec

const LS_KEY = "nonghastly_endpoint";

const messagesEl = document.getElementById("messages");
const inputEl = document.getElementById("input");
const sendBtn = document.getElementById("send");
const statusEl = document.getElementById("status");
const composer = document.getElementById("composer");
const endpointForm = document.getElementById("endpoint-bar");
const endpointInput = document.getElementById("endpoint");

const history = []; // { role: "user" | "assistant", content }

// Accepts a bare tunnel host or a full /generate URL; normalizes to /generate.
function normalizeEndpoint(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  let url;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol)) return null;
  if (!url.pathname || url.pathname === "/") url.pathname = "/generate";
  return url.toString();
}

let ENDPOINT = normalizeEndpoint(localStorage.getItem(LS_KEY) || "");
if (ENDPOINT) {
  endpointInput.value = ENDPOINT;
  statusEl.textContent = "endpoint set";
}

endpointForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const next = normalizeEndpoint(endpointInput.value);
  if (!next) {
    statusEl.textContent = "invalid URL";
    return;
  }
  ENDPOINT = next;
  endpointInput.value = next;
  localStorage.setItem(LS_KEY, next);
  statusEl.textContent = "endpoint set";
});

function buildPrompt() {
  let p = SYSTEM_PROMPT + "\n\n";
  for (const m of history) {
    p += (m.role === "user" ? "User: " : "Assistant: ") + m.content + "\n";
  }
  return p + "Assistant:";
}

// server decodes the full sequence, so the prompt comes back in the response
function extractReply(fullText, promptSent) {
  let text = fullText.startsWith(promptSent) ? fullText.slice(promptSent.length) : fullText;
  const stop = text.search(/\n\s*(User:|System:)/);
  if (stop !== -1) text = text.slice(0, stop);
  return text.trim();
}

function addBubble(kind, text) {
  const div = document.createElement("div");
  div.className = `bubble bubble--${kind}`;
  div.textContent = text;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return div;
}

function setBusy(busy) {
  sendBtn.disabled = busy;
  inputEl.disabled = busy;
}

async function send() {
  if (!ENDPOINT) {
    addBubble("error", "Set the endpoint URL first (top bar).");
    return;
  }
  const content = inputEl.value.trim();
  if (!content) return;

  history.push({ role: "user", content });
  addBubble("user", content);
  inputEl.value = "";
  setBusy(true);

  const thinking = addBubble("assistant", "…");
  const prompt = buildPrompt();

  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt,
        max_new_tokens: MAX_NEW_TOKENS,
        temperature: TEMPERATURE,
      }),
    });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    const data = await res.json();
    const reply = extractReply(String(data.response ?? ""), prompt) || "(empty reply)";
    history.push({ role: "assistant", content: reply });
    thinking.textContent = reply;
    statusEl.textContent = "connected";
  } catch (err) {
    thinking.remove();
    addBubble("error", `Couldn't reach the endpoint — is the Kaggle session and tunnel still up? (${err.message})`);
    statusEl.textContent = "endpoint unreachable";
  } finally {
    setBusy(false);
    inputEl.focus();
  }
}

composer.addEventListener("submit", (e) => {
  e.preventDefault();
  send();
});

inputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    send();
  }
});
