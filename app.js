// Offline, client-side caption generator (no external APIs).
// Uses prompt templates, simple NLP-ish helpers, and controlled randomness.

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const TONES = {
  friendly: [
    "Just {verb} {topic}! {spark}",
    "{hook} {topic} — {cta}",
    "{topic} and big smiles today. {emoji}",
    "{topic}. {punch}",
  ],
  professional: [
    "{topic}: {insight}. {cta}",
    "On {topic}. {value} {cta}",
    "{hook} {topic}. {wrap}",
    "Delivering on {topic} with focus and clarity. {cta}",
  ],
  witty: [
    "{hook} {topic}? Because {quip}. {emoji}",
    "{topic}. {pun} Don’t @ me.",
    "Plot twist: {topic}. {emoji}",
    "{topic} — powered by coffee and {quip}.",
  ],
  inspirational: [
    "{hook} {topic}. {inspire}",
    "Every step on {topic} is progress. {spark}",
    "{topic}. Keep going — future you is watching. {emoji}",
    "Turning {topic} into momentum. {inspire}",
  ],
  playful: [
    "{topic} but make it ✨. {emoji}",
    "POV: {topic}. {spark}",
    "{topic}? Say less. {emoji}",
    "Adding {topic} to cart 🛒 {punch}",
  ],
  poetic: [
    "{topic}, where edges soften and time slows. {emoji}",
    "In the hush of {topic}, a small thunder of joy. {spark}",
    "{topic} — a thread of light between today and tomorrow.",
    "We gather {topic}, and call it wonder. {wrap}",
  ],
};

const HASHTAG_SEEDS = {
  general: ["#trending", "#fyp", "#loveit", "#daily", "#today", "#newpost"],
  tech: ["#tech", "#innovation", "#engineering", "#buildinpublic", "#maker"],
  marketing: ["#marketing", "#branding", "#storytelling", "#socialmedia", "#growth"],
  fitness: ["#fitness", "#wellness", "#gym", "#health", "#sweat"],
  travel: ["#travel", "#wander", "#explore", "#adventure", "#travelgram"],
  food: ["#food", "#foodie", "#delicious", "#homemade", "#yum"],
};

const EMOJIS = ["✨","⚡","🔥","🌿","🌟","💡","🚀","💪","🍃","🎯","🧠","🛠️","💼","📸","🎉","💫"];

function rand(arr){return arr[Math.floor(Math.random()*arr.length)]}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function titleCase(str){
  return str.replace(/\s+/g,' ').trim().replace(/\b\w/g, c=>c.toUpperCase());
}

function lengthLabel(v){
  const map = {1:"Ultra short",2:"Short",3:"Medium",4:"Long",5:"Story"};
  return map[v] || "Medium";
}

function prune(text, level){
  // level 1..5 (shorter → lower number)
  const limits = {1:60,2:100,3:160,4:220,5:320};
  const max = limits[level] || 160;
  // naive trim with sentence boundary preference
  if(text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastStop = Math.max(cut.lastIndexOf("."), cut.lastIndexOf("!"), cut.lastIndexOf("?"));
  return (lastStop > 40 ? cut.slice(0,lastStop+1) : cut.trim() + "…");
}

function smartHashtags(topic, audience, extras){
  let pool = new Set(HASHTAG_SEEDS[audience] || []);
  // heuristic tags from topic/extras
  const words = (topic + " " + extras.join(" ")).toLowerCase().match(/[a-z0-9]+/g) || [];
  for(const w of words){
    if(w.length > 3 && w.length < 18){
      pool.add("#" + w.replace(/[^a-z0-9]/g,''));
    }
  }
  const list = shuffle([...pool]).slice(0, 6);
  // ensure uniqueness and reasonable length
  return list.filter(t => t.length <= 20);
}

function maybeEmoji(enabled){
  return enabled ? rand(EMOJIS) : "";
}

// Lightweight micro-copy fragments
const LIB = {
  hook: ["Quick peek:", "Hot take:", "Fun fact:", "Behind the scenes:", "Real talk:", "Note to self:"],
  spark: ["Let’s go!", "Let’s build.", "Onwards.", "We move.", "Stay curious.", "Small steps, big momentum."],
  punch: ["Done is better than perfect.", "Details matter.", "Zero fluff, all substance.", "Crafted with care."],
  inspire: ["Dream in progress.", "Start where you are.", "Momentum beats motivation.", "Keep showing up."],
  quip: ["we can", "why not", "because curiosity", "that’s the tweet", "because science"],
  value: ["Key takeaways inside", "Context that matters", "Numbers tell the story", "Clarity over noise"],
  wrap: ["Thoughts?", "What would you add?", "More soon.", "Thread in comments."],
  pun: ["no cap-tion", "it just clicked", "we've got it covered", "steel-ing the show", "ore you ready"],
  insight: ["lessons learned", "what worked (and what didn’t)", "the signal from the noise", "from plan to practice"]
};

function templater(tpl, ctx){
  return tpl.replace(/\{(\w+)\}/g, (_, k) => ctx[k] ?? "");
}

function generateOne({topic, tone, audience, length, addEmojis, addTags, keywords}){
  const tpl = rand(TONES[tone] || TONES.friendly);
  const base = templater(tpl, {
    topic,
    hook: rand(LIB.hook),
    spark: rand(LIB.spark),
    punch: rand(LIB.punch),
    inspire: rand(LIB.inspire),
    quip: rand(LIB.quip),
    value: rand(LIB.value),
    wrap: rand(LIB.wrap),
    pun: rand(LIB.pun),
    insight: rand(LIB.insight),
    cta: audience === "marketing" ? "Full story below." : "Thoughts?",
    emoji: maybeEmoji(addEmojis),
  });
  let out = base;

  // sprinkle keywords
  const kws = keywords.filter(Boolean).slice(0, 4);
  if(kws.length){
    const tail = " " + kws.map(k => k.startsWith("#") ? k : titleCase(k)).join(" • ");
    out += tail;
  }

  // hashtags at the end
  if(addTags){
    const tags = smartHashtags(topic, audience, kws);
    if(tags.length) out += "\n" + tags.join(" ");
  }
  // length normalization
  return prune(out, length);
}

function getInputs(){
  const length = +$("#length").value;
  const tone = $("#tone").value;
  const audience = $("#audience").value;
  const topic = ($("#topic").value || "").trim();
  const keywords = ($("#keywords").value || "")
    .split(",")
    .map(s => s.trim())
    .filter(Boolean);
  const addEmojis = $("#emojis").checked;
  const addTags = $("#hashtags").checked;
  return {topic, tone, audience, length, addEmojis, addTags, keywords};
}

function card(text){
  const el = document.createElement("div");
  el.className = "card";
  el.innerHTML = `
    <div class="tools">
      <button class="copy">Copy</button>
      <button class="regenerate">Regenerate</button>
    </div>
    <p>${text.replace(/\n/g,"<br/>")}</p>
    <div class="badge">Generated · ${new Date().toLocaleTimeString()}</div>
  `;
  el.querySelector(".copy").addEventListener("click", async () => {
    try{ await navigator.clipboard.writeText(text); el.querySelector(".badge").textContent = "Copied!"; }
    catch{ el.querySelector(".badge").textContent = "Copy failed"; }
  });
  el.querySelector(".regenerate").addEventListener("click", () => {
    const inputs = getInputs();
    const fresh = generateOne(inputs);
    el.querySelector("p").innerHTML = fresh.replace(/\n/g,"<br/>");
  });
  return el;
}

function updateLengthLabel(){
  $("#lengthLabel").textContent = lengthLabel(+$("#length").value);
}

function ensureTopic(){
  const t = $("#topic").value.trim();
  if(t) return true;
  $("#topic").focus();
  $("#topic").placeholder = "Please add a topic first 🙂";
  return false;
}

function main(){
  updateLengthLabel();
  $("#length").addEventListener("input", updateLengthLabel);

  $("#generate").addEventListener("click", () => {
    if(!ensureTopic()) return;
    const inputs = getInputs();
    const results = $("#results");
    results.innerHTML = "";
    // produce 3 variants
    for(let i=0;i<3;i++){
      const txt = generateOne(inputs);
      results.appendChild(card(txt));
    }
  });

  $("#remix").addEventListener("click", () => {
    if(!ensureTopic()) return;
    const inputs = getInputs();
    const results = $("#results");
    // append two more variants
    for(let i=0;i<2;i++){
      const txt = generateOne(inputs);
      results.appendChild(card(txt));
    }
  });

  $("#clear").addEventListener("click", () => {
    $("#results").innerHTML = "";
    $("#topic").value = "";
    $("#keywords").value = "";
  });
}

document.addEventListener("DOMContentLoaded", main);
