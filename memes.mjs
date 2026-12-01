export const categories = { life: "everyday life", work: "work-ish", tech: "tech support", existential: "existential" };

export const memes = [
  { id: "just-one-tab", category: "tech", title: "Just one more tab", top: "me: just one more tab", bottom: "my laptop: preparing for takeoff", art: "laptop", color: "#b9c9ed", height: 390 },
  { id: "available", category: "work", title: "Emotionally out of office", top: "my calendar says available.", bottom: "my soul says absolutely not.", art: "calendar", color: "#f0d6df", height: 340 },
  { id: "five-minutes", category: "life", title: "A quick five-minute break", top: "taking a quick 5 minute break", bottom: "anyway, it's thursday now.", art: "clock", color: "#ead883", height: 420 },
  { id: "fine", category: "existential", title: "Everything is a situation", top: "it's not a crisis", bottom: "it's a limited edition experience", art: "flower", color: "#b8ceaa", height: 360 },
  { id: "meeting", category: "work", title: "This meeting could have been", top: "this meeting could have been", bottom: "a thought you kept to yourself", art: "receipt", color: "#f3eee1", height: 420 },
  { id: "one-task", category: "life", title: "Completed one task", top: "completed one (1) task", bottom: "i deserve to disappear into the woods", art: "mountain", color: "#bad5bb", height: 360 },
  { id: "works-locally", category: "tech", title: "Works on my machine", top: '"but it works on my machine"', bottom: "then we shall ship your machine.", art: "box", color: "#f3a978", height: 360 },
  { id: "brain-tabs", category: "existential", title: "The brain has left the chat", top: "brain.exe has stopped working", bottom: "would you like to overthink instead?", art: "error", color: "#b9b1d6", height: 350 },
  { id: "little-treat", category: "life", title: "Financially a little treat", top: "it's just a little treat", bottom: "— me, for the 8th time today", art: "coffee", color: "#f2b6a8", height: 390 },
  { id: "quick-question", category: "work", title: "Quick question jumpscare", top: "nothing humbles you faster than", bottom: '"hey, got a quick question?"', art: "chat", color: "#bad8df", height: 340 },
  { id: "css", category: "tech", title: "A very minor CSS change", top: "changed one line of css", bottom: "the footer is in another timezone", art: "browser", color: "#e8d785", height: 410 },
  { id: "social-battery", category: "life", title: "Social battery critically low", top: "i came. i saw.", bottom: "i would like to go home now.", art: "battery", color: "#c5cfed", height: 340 },
  { id: "new-personality", category: "existential", title: "New personality pending", top: "maybe a new playlist", bottom: "will fix the entire situation", art: "music", color: "#dfb6d5", height: 390 },
  { id: "urgent", category: "work", title: "Everything is urgent", top: "if everything is urgent", bottom: "nothing is. hope this helps.", art: "fire", color: "#edbb82", height: 380 },
  { id: "password", category: "tech", title: "Your password was incorrect", top: "forgot password → new password", bottom: '"cannot use your old password"', art: "lock", color: "#b4cbc0", height: 355 },
  { id: "outside", category: "life", title: "Went outside. Graphics are good.", top: "went outside today", bottom: "graphics: 10/10. storyline: unclear.", art: "sun", color: "#ddd6a8", height: 400 },
  { id: "loading", category: "existential", title: "A work in progress", top: "becoming my best self", bottom: "estimated time remaining: yes", art: "loading", color: "#b7c8e3", height: 330 },
  { id: "per-my-email", category: "work", title: "Per my last ounce of patience", top: "per my last email", bottom: "(per my last ounce of patience)", art: "envelope", color: "#e5c4a9", height: 390 },
  { id: "update", category: "tech", title: "The mandatory update", top: "device: update will take 2 minutes", bottom: "narrator: it would not.", art: "loading", color: "#ccc0df", height: 360 },
  { id: "weekend", category: "existential", title: "The weekend speedrun", top: "friday → blink → monday", bottom: "i would like to report a time theft.", art: "clock", color: "#e7b6ac", height: 370 },
];

export function filterMemes(items, category, query, favorites) {
  const search = query.trim().toLowerCase();
  return items.filter(meme =>
    (category === "all" || (category === "saved" ? favorites.has(meme.id) : meme.category === category)) &&
    `${meme.title} ${meme.top} ${meme.bottom} ${categories[meme.category]}`.toLowerCase().includes(search)
  );
}

export function shuffled(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function parseFavorites(value, collection = memes) {
  const ids = JSON.parse(value ?? "[]");
  if (!Array.isArray(ids) || ids.some(id => typeof id !== "string")) {
    throw new TypeError("The saved stash is not a list of meme IDs.");
  }
  const knownIds = new Set(collection.map(meme => meme.id));
  return new Set(ids.filter(id => knownIds.has(id)));
}

export function collageItems(items, favorites, visible) {
  return favorites.size ? items.filter(meme => favorites.has(meme.id)) : visible.slice(0, 6);
}

const ink = "#24241f";
const line = `fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"`;
const eyes = `<circle cx="-16" cy="0" r="4" fill="${ink}"/><circle cx="16" cy="0" r="4" fill="${ink}"/><path d="M-9 17q9 8 18 0" ${line}/>`;
const face = (x, y) => `<g transform="translate(${x} ${y})">${eyes}</g>`;

function artwork(type) {
  switch (type) {
    case "laptop": return `<g transform="rotate(-6)"><rect x="-91" y="-65" width="182" height="120" rx="8" fill="#f3eee1" stroke="${ink}" stroke-width="4"/><rect x="-78" y="-52" width="156" height="91" rx="2" fill="#353c51"/><path d="m-31-16-16 13 16 13m61-26L46-3 30 10M8-26-8 20" stroke="#bce3ad" stroke-width="4" fill="none"/><path d="m-91 55-24 19h230L91 55" fill="#e1dfd7" stroke="${ink}" stroke-width="4"/><path d="m-112 90-20 17m244-17 20 17m-36-207 9-21m-42 17 2-23" ${line}/></g>`;
    case "calendar": return `<g transform="rotate(5)"><rect x="-82" y="-67" width="164" height="146" rx="7" fill="#faf7ed" stroke="${ink}" stroke-width="4"/><path d="M-82-30H82" ${line}/><path d="M-45-83v29M45-83v29" ${line}/><text x="0" y="-42" font-size="17" font-family="monospace" text-anchor="middle" fill="${ink}">MONDAY. AGAIN.</text>${face(0, 14)}<path d="m-66 61 131-2" stroke="#f4542d" stroke-width="4"/></g>`;
    case "clock": return `<g transform="rotate(-9)"><circle cy="1" r="78" fill="#faf7ed" stroke="${ink}" stroke-width="4"/><path d="M0-61v9m61 9-8 5m8 39h-9M0 62v-9m-61-9 8-5m-8-39h9M0-40V1l30 17" ${line}/><circle cy="1" r="5" fill="${ink}"/><path d="m-63-77-17-15m143 15 17-15m-127 169-10 14m104-14 10 14" ${line}/><path d="m-93-21-19-5m205 5 19-5" ${line}/></g>`;
    case "flower": return `<path d="M0 94V12m0 51q-64-40-57-4 8 23 57 20m0-31q55-41 56-10 0 24-56 27" fill="#738f56" stroke="${ink}" stroke-width="4"/><g transform="translate(0 -35)"><path d="M0-30c-65-77-97 5-46 31-77 49-2 95 28 47 27 77 103 34 62-14 82-3 61-89-1-66C47-98-28-102 0-30Z" fill="#f2bc76" stroke="${ink}" stroke-width="4"/><circle r="35" fill="#f6f3eb" stroke="${ink}" stroke-width="3"/>${face(0,-6)}</g>`;
    case "receipt": return `<g transform="rotate(-5)"><path d="M-73-106  -58-96 -43-106 -28-96 -13-106 2-96 17-106 32-96 47-106 62-96 77-106V106l-15-10-15 10-15-10-15 10-15-10-15 10-15-10-15 10-15-10-15 10Z" fill="#fffdf7" stroke="${ink}" stroke-width="3"/><g font-family="monospace" text-anchor="middle" fill="${ink}"><text y="-66" font-size="16" font-weight="bold">MEETING RECEIPT</text><text y="-34" font-size="12">time spent .... 60m</text><text y="-8" font-size="12">value added ... 0</text><text y="18" font-size="12">brain cells ... -4</text><text y="57" font-size="18" font-weight="bold">TOTAL: WHY</text><text y="84" font-size="9">NO REFUNDS. SORRY.</text></g></g>`;
    case "mountain": return `<circle cx="60" cy="-56" r="24" fill="#e8cd6c" stroke="${ink}" stroke-width="3"/><path d="m-124 78 78-149 63 105 40-68 69 112Z" fill="#728c65" stroke="${ink}" stroke-width="4"/><path d="m-67-31 21-40 28 47-28-10Z" fill="#f6f3eb" stroke="${ink}" stroke-width="3"/><path d="M-115 79H127" ${line}/><path d="M-86 78V31m-16 23 16-23 16 23m10 24V52m-11 12 11-15 11 15" ${line}/>`;
    case "box": return `<g transform="rotate(-7)"><path d="m0-67 88 38v91L0 98l-88-36v-91Z" fill="#c5986b" stroke="${ink}" stroke-width="4"/><path d="m-88-29 88 36 88-36M0 7v91M-45-49 43-12v27l-17-6-3-28" fill="#e4c09a" stroke="${ink}" stroke-width="3"/><path d="m-88-29-24-30 87 36L0 7m0-74 25-27 90 38-27 27" fill="#e8c8a4" stroke="${ink}" stroke-width="3"/><text x="42" y="52" font-family="monospace" font-size="13" text-anchor="middle" transform="rotate(-20 42 52)" fill="${ink}">FRAGILE</text></g>`;
    case "error": return `<g transform="rotate(-3)"><rect x="-116" y="-73" width="232" height="142" fill="#eeeae1" stroke="${ink}" stroke-width="4"/><path d="M-116-44H116" ${line}/><rect x="-109" y="-66" width="218" height="15" fill="#625f99"/><text x="-99" y="-54" font-size="9" font-family="monospace" fill="white">a totally normal brain</text><text x="-83" y="14" font-size="51" fill="#f4542d" font-family="Arial" font-weight="bold">!</text><text x="26" y="-7" text-anchor="middle" font-family="monospace" font-size="12" fill="${ink}">Thought not found.</text><rect x="-1" y="17" width="67" height="28" fill="#ddd8cf" stroke="${ink}" stroke-width="2"/><text x="32" y="36" text-anchor="middle" font-family="monospace" font-size="12" fill="${ink}">same</text></g>`;
    case "coffee": return `<g transform="rotate(8)"><path d="M-59-43h118L45 92h-90Z" fill="#faf5e8" stroke="${ink}" stroke-width="4"/><path d="M-63-43v-17H63v17Z" fill="#8b694e" stroke="${ink}" stroke-width="4"/><path d="M-51-60v-13H51v13Z" fill="#8b694e" stroke="${ink}" stroke-width="4"/><path d="M-53-4H54L48 55h-96Z" fill="#a5b88a" stroke="${ink}" stroke-width="3"/>${face(0,13)}<path d="M-21-91q-12-15 1-26m28 26q-12-15 1-26" ${line}/></g>`;
    case "chat": return `<g transform="rotate(-5)"><rect x="-107" y="-57" width="195" height="96" rx="18" fill="#f9f6ec" stroke="${ink}" stroke-width="4"/><path d="m-65 39-15 24 46-24" fill="#f9f6ec" stroke="${ink}" stroke-width="4"/><circle cx="-55" cy="-8" r="7" fill="${ink}"/><circle cx="-10" cy="-8" r="7" fill="${ink}"/><circle cx="35" cy="-8" r="7" fill="${ink}"/><rect x="-22" y="52" width="133" height="50" rx="15" fill="#90aa7b" stroke="${ink}" stroke-width="3"/><text x="44" y="83" font-family="monospace" text-anchor="middle" font-size="17" fill="${ink}">[panic]</text></g>`;
    case "browser": return `<g transform="rotate(4)"><rect x="-112" y="-83" width="224" height="155" rx="5" fill="#f8f6ee" stroke="${ink}" stroke-width="4"/><path d="M-112-54H112" ${line}/><circle cx="-94" cy="-68" r="4" fill="#f4542d"/><circle cx="-78" cy="-68" r="4" fill="#dfba56"/><circle cx="-62" cy="-68" r="4" fill="#8caa73"/><rect x="-94" y="-34" width="83" height="58" fill="#b9c9ed" stroke="${ink}" stroke-width="2"/><path d="M9-26h83M9-9h63M9 8h74" stroke="#aaa89d" stroke-width="5"/><rect x="33" y="61" width="104" height="34" fill="#f4542d" stroke="${ink}" stroke-width="3"/><text x="85" y="83" font-family="monospace" text-anchor="middle" font-size="13" fill="${ink}">footer??</text></g>`;
    case "battery": return `<g transform="rotate(-9)"><rect x="-99" y="-45" width="183" height="88" rx="9" fill="#f8f5e9" stroke="${ink}" stroke-width="4"/><path d="M85-19h16v36H85" fill="${ink}"/><rect x="-88" y="-34" width="26" height="66" rx="3" fill="#f4542d"/><path d="m-27-13 13 13-13 13M18-13 5 0l13 13" ${line}/><text x="-7" y="84" font-family="monospace" text-anchor="middle" font-size="15" fill="${ink}">PLEASE DO NOT PERCEIVE ME</text></g>`;
    case "music": return `<g transform="rotate(-7)"><rect x="-78" y="-97" width="156" height="192" rx="10" fill="#f8f4eb" stroke="${ink}" stroke-width="4"/><rect x="-63" y="-81" width="126" height="105" rx="3" fill="#827795" stroke="${ink}" stroke-width="2"/><path d="M-9-53V-5m0-35 39-10v36m-39-5c-25-10-29 20-10 20 13 0 10-14 10-14m39-13c-25-10-29 20-10 20 13 0 10-14 10-14" stroke="#efe6bf" stroke-width="5" fill="none"/><path d="M-58 43H58" stroke="${ink}" stroke-width="3"/><circle cx="-26" cy="43" r="4" fill="${ink}"/><path d="m-4 60 17 10-17 10Z" fill="${ink}"/><path d="M-27 63v14m-8-7 8-7v14Zm58-7 8-7v14Z" fill="${ink}"/></g>`;
    case "fire": return `<path d="M-15-103c30 42 9 44 31 63 5-20 11-23 18-31 1 43 47 63 44 105C75 111-81 111-78 35c1-39 33-48 38-83 9 12 14 22 11 40 22-18-1-60 14-95Z" fill="#f4773d" stroke="${ink}" stroke-width="4"/><path d="M-7 4C13 26 6 40 24 25 58 76-36 103-37 51-38 27-16 22-7 4Z" fill="#f5d276" stroke="${ink}" stroke-width="3"/>${face(0,47)}`;
    case "lock": return `<g transform="rotate(7)"><path d="M-43-15v-40c0-63 86-63 86 0v40" fill="none" stroke="${ink}" stroke-width="18"/><path d="M-43-15v-40c0-63 86-63 86 0v40" fill="none" stroke="#f3eee1" stroke-width="10"/><rect x="-69" y="-21" width="138" height="111" rx="10" fill="#e7bf6a" stroke="${ink}" stroke-width="4"/><circle cy="20" r="11" fill="${ink}"/><path d="m-4 25-4 27H8L4 25" fill="${ink}"/><path d="m92-32 16-14m-14 42h19m-211-35-15-13" ${line}/></g>`;
    case "sun": return `<g><circle cy="-8" r="57" fill="#efb95b" stroke="${ink}" stroke-width="4"/>${face(0,-13)}<path d="M0-91v-17M0 76v17M-83-8h-17M83-8h17m-42-66 12-13m-128 145 12-13m0-119-12-13m128 145-12-13" ${line}/><path d="M-130 110q55-55 104-20 60-80 155 2" fill="#94ac77" stroke="${ink}" stroke-width="4"/></g>`;
    case "loading": return `<g><rect x="-114" y="-28" width="228" height="48" rx="24" fill="#f4f0e5" stroke="${ink}" stroke-width="4"/><rect x="-105" y="-19" width="54" height="30" rx="15" fill="#f4542d"/><text y="62" text-anchor="middle" font-size="15" font-family="monospace" fill="${ink}">23% ... probably.</text><path d="m0-61 1-22m28 28 12-17m-70 17-12-17" ${line}/></g>`;
    case "envelope": return `<g transform="rotate(-8)"><rect x="-104" y="-64" width="208" height="144" rx="5" fill="#f6f0dc" stroke="${ink}" stroke-width="4"/><path d="m-104-64 104 82 104-82M-104 80l71-64m137 64L33 16" ${line}/><rect x="49" y="-48" width="36" height="42" fill="#a8bd8f" stroke="${ink}" stroke-width="2"/><path d="M-71 48h50m-50 13h31" stroke="#aaa18a" stroke-width="3"/></g>`;
    default: throw new Error(`Unknown illustration: ${type}`);
  }
}

function escapeXml(text) {
  return text.replace(/[<>&"']/g, char => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[char]);
}

function wrapText(text, maxLength) {
  const lines = [""];
  for (const word of text.split(" ")) {
    const current = lines.length - 1;
    if (lines[current] && `${lines[current]} ${word}`.length > maxLength) lines.push(word);
    else lines[current] += `${lines[current] ? " " : ""}${word}`;
  }
  return lines;
}

export function memeSvg(meme) {
  const width = 400;
  const height = meme.height;
  const topLines = wrapText(meme.top, 29);
  const bottomLines = wrapText(meme.bottom, 29);
  const text = (lines, y) => lines.map((line, i) => `<text x="200" y="${y + i * 27}" text-anchor="middle" fill="${ink}" font-family="Arial, Helvetica, sans-serif" font-size="21" font-weight="700" letter-spacing="-.5">${escapeXml(line)}</text>`).join("");
  const artY = (55 + topLines.length * 27 + height - 45 - bottomLines.length * 27) / 2;
  const artScale = Math.min(1, (height - 110 - (topLines.length + bottomLines.length) * 27) / 220);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${meme.color}"/><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".055"/></feComponentTransfer><feBlend in="SourceGraphic" mode="multiply"/></filter><g filter="url(#grain)"><rect width="${width}" height="${height}" fill="${meme.color}"/>${text(topLines, 44)}<g transform="translate(200 ${artY}) scale(${artScale})">${artwork(meme.art)}</g>${text(bottomLines, height - 27 - (bottomLines.length - 1) * 27)}<text x="386" y="${height - 9}" text-anchor="end" fill="${ink}" opacity=".45" font-family="monospace" font-size="7">cooked. / original nonsense</text></g></svg>`;
}

export function memeImage(meme) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(memeSvg(meme))}`;
}
