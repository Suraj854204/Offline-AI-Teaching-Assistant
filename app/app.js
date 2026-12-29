const $ = id => document.getElementById(id);
let docs = [], df = new Map(), avg = 1;
const STOP = new Set("a an the is are was were what why how did do does in on of to and for where who when this that these those it its with from".split(" "));
const words = t => (t.toLowerCase().match(/[a-z0-9]+/g) || []).filter(w => !STOP.has(w))
  .map(w => w.length > 4 ? w.replace(/(ing|ed|es|s)$/, "") : w);

function loadDocs(text) {
  docs = text.split("\n").filter(l => l.trim()).map(JSON.parse);
  df = new Map();
  for (const d of docs) {
    d.w = words(d.section + " " + d.text);
    for (const w of new Set(d.w)) df.set(w, (df.get(w) || 0) + 1);
  }
  avg = docs.reduce((s, d) => s + d.w.length, 0) / docs.length;
  $("bookfile").hidden = true;
}
fetch("docs.jsonl").then(r => { if (!r.ok) throw 0; return r.text(); }).then(loadDocs)
  .catch(() => $("bookfile").hidden = false);
$("file").onchange = async e => loadDocs(await e.target.files[0].text());

function search(q, k = 4) {               // BM25 keyword search
  const terms = [...new Set(words(q))];
  return docs.map(d => {
    let score = 0;
    for (const t of terms) {
      const tf = d.w.filter(w => w === t).length;
      if (tf) score += Math.log(1 + (docs.length - df.get(t) + .5) / (df.get(t) + .5))
        * tf * 2.2 / (tf + 1.2 * (.25 + .75 * d.w.length / avg));
    }
    return { d, score };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, k).map(x => x.d);
}

async function chat(system, user, max) {
  const online = $("net").value === "online";
  const body = { messages: [{ role: "system", content: system }, { role: "user", content: user }],
    temperature: 0, max_tokens: max };
  const headers = { "Content-Type": "application/json" };
  if (online) {
    body.model = $("model").value.trim();
    if ($("key").value) headers.Authorization = "Bearer " + $("key").value;
  } else body.chat_template_kwargs = { enable_thinking: false };
  const url = online ? $("url").value.trim() : "/v1/chat/completions";
  const r = await fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
  if (!r.ok) throw new Error("Server replied " + r.status);
  return (await r.json()).choices[0].message.content.trim();
}

const needsTranslation = q => /[\u0900-\u097F]/.test(q) ||
  /\b(kya|kyun|kaun|kaise|kahan|kab|tha|thi|hota|hai|samjhao|batao)\b/i.test(q);

async function ask() {
  const q = $("q").value.trim();
  if (!q) return;
  const card = document.createElement("article");
  card.textContent = q + "\n\nThinking…";
  $("log").prepend(card);
  $("ask").disabled = true;
  const start = performance.now();
  try {
    let answer, sources = [];
    if ($("mode").value === "book") {
      if (!docs.length) throw new Error("Textbook not loaded. Add docs.jsonl first.");
      const english = needsTranslation(q)
        ? await chat("Translate the question into English. Reply with only the English question.", q, 80) : q;
      sources = search(english);
      answer = sources.length ? await chat(
        "You are a teaching assistant. Answer ONLY from the passages. If they do not contain the answer, reply exactly: NOT IN BOOK. Use simple English, at most 5 sentences.",
        "Passages:\n" + sources.map((d, i) => `[${i + 1}] ${d.text}`).join("\n\n") + "\n\nQuestion: " + english, 350)
        : "NOT IN BOOK";
    } else {
      answer = await chat("You are a patient teacher for Classes 6 to 8. Reply in the language of the question. Give a short answer, simple steps, one daily life example and one check question. For maths show every step. If unsure, say so.", q, 600);
    }
    card.textContent = q + "\n\n" + answer + "\n\n";
    const note = document.createElement("small");
    note.textContent = `${((performance.now() - start) / 1000).toFixed(1)} s. Draft answer: please check it.`;
    card.append(note);
    if (sources.length && !answer.includes("NOT IN BOOK")) {
      const det = document.createElement("details");
      det.innerHTML = "<summary>Passages given to the model</summary>";
      for (const d of sources) {
        const p = document.createElement("p");
        p.textContent = `Chapter ${d.chapter}, page ${d.page_start}, ${d.section}: ${d.text}`;
        det.append(p);
      }
      card.append(det);
    }
  } catch (e) {
    card.textContent = q + "\n\nCould not answer: " + e.message + ". Check that the server is running.";
  }
  $("ask").disabled = false;
}
$("ask").onclick = ask;
$("q").onkeydown = e => { if (e.ctrlKey && e.key === "Enter" && !$("ask").disabled) ask(); };
$("net").onchange = () => { $("online").hidden = $("net").value !== "online"; };
async function health() {
  try { $("status").textContent = (await fetch("/health")).ok ? "Laptop model is ready" : "Laptop model is loading…"; }
  catch { $("status").textContent = "Laptop model is not running"; }
}
health(); setInterval(health, 5000);
