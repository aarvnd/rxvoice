'use strict';
/**
 * RxVoice rule-based prescription parser.
 *
 * Turns a doctor's dictation (English, Hinglish or Hindi in Devanagari, with or
 * without punctuation) into a structured prescription. Fully deterministic: no
 * network, no model. The one safety rule it never breaks: a medicine name that
 * is not confidently matched is kept as spoken and flagged `unclear`, never guessed.
 */
const { MEDICINES } = require('./medicines');

// ---------------------------------------------------------------------------
// Vocabulary
// ---------------------------------------------------------------------------

// Devanagari words that hi-IN speech recognition returns, mapped to the roman
// forms the rules below understand. Unknown Devanagari words are left as they are.
const DEVANAGARI_WORDS = {
  'मरीज': 'patient', 'पेशेंट': 'patient', 'रोगी': 'patient', 'नाम': 'naam', 'उम्र': 'umar', 'उमर': 'umar', 'आयु': 'umar',
  'साल': 'saal', 'वर्ष': 'saal', 'महिला': 'mahila', 'औरत': 'mahila', 'पुरुष': 'purush', 'आदमी': 'purush',
  'बुखार': 'bukhar', 'खांसी': 'khansi', 'दर्द': 'dard', 'सिर': 'sir', 'सिरदर्द': 'sir dard', 'पेट': 'pet', 'बदन': 'badan',
  'उल्टी': 'ulti', 'दस्त': 'dast', 'कमजोरी': 'kamzori', 'चक्कर': 'chakkar', 'सर्दी': 'sardi', 'जुकाम': 'zukam', 'गला': 'gala', 'खराब': 'kharab',
  'गोली': 'goli', 'गोलियां': 'goli', 'गोलियों': 'goli', 'टैबलेट': 'tablet', 'कैप्सूल': 'capsule', 'सिरप': 'syrup', 'चम्मच': 'chammach', 'बूंद': 'boond', 'बूंदें': 'boond',
  'दिन': 'din', 'दिनों': 'din', 'में': 'mein', 'बार': 'baar', 'रोज': 'roz', 'रोजाना': 'roz', 'हर': 'har', 'घंटे': 'ghante',
  'खाने': 'khane', 'खाना': 'khana', 'भोजन': 'bhojan', 'नाश्ते': 'nashte', 'के': 'ke', 'की': 'ki', 'का': 'ka', 'बाद': 'baad', 'पहले': 'pehle', 'से': 'se', 'साथ': 'saath',
  'रात': 'raat', 'को': 'ko', 'सुबह': 'subah', 'शाम': 'shaam', 'दोपहर': 'dopahar', 'खाली': 'khali', 'सोते': 'sote', 'समय': 'samay',
  'हफ्ते': 'hafte', 'हफ्ता': 'hafte', 'सप्ताह': 'hafte', 'महीने': 'mahine', 'महीना': 'mahine', 'तक': 'tak', 'और': 'aur', 'लिए': 'liye',
  'एक': 'ek', 'दो': 'do', 'तीन': 'teen', 'चार': 'char', 'पांच': 'paanch', 'छह': 'chhe', 'छः': 'chhe', 'छे': 'chhe', 'सात': 'saat', 'आठ': 'aath', 'नौ': 'nau', 'दस': 'das',
  'पंद्रह': 'pandrah', 'बीस': 'bees', 'तीस': 'tees', 'आधा': 'aadha', 'आधी': 'aadha', 'डेढ़': 'dedh', 'ढाई': 'dhai',
  'दिखाएं': 'dikhayen', 'दिखाना': 'dikhayen', 'दिखाइए': 'dikhayen', 'दिखाइये': 'dikhayen', 'आएं': 'aayen', 'आना': 'aana', 'मिलें': 'milen', 'वापस': 'wapas', 'दोबारा': 'dobara',
  'एमजी': 'mg', 'मिलीग्राम': 'mg', 'एमएल': 'ml', 'जरूरत': 'zaroorat', 'पड़ने': 'padne', 'पर': 'par',
  'पानी': 'paani', 'आराम': 'aaram', 'सलाह': 'salah', 'है': 'hai', 'हैं': 'hain',
  // medicine names as Hindi speech recognition writes them
  'पैरासिटामोल': 'paracetamol', 'पेरासिटामोल': 'paracetamol', 'पैरासिटामॉल': 'paracetamol', 'डोलो': 'dolo', 'क्रोसिन': 'crocin',
  'सेटिरिजिन': 'cetirizine', 'सिट्रीजीन': 'cetirizine', 'सेट्रीजिन': 'cetirizine', 'सिट्रिजिन': 'cetirizine',
  'एजिथ्रोमाइसिन': 'azithromycin', 'अजिथ्रोमाइसिन': 'azithromycin', 'एजी': 'azee',
  'अमोक्सिसिलिन': 'amoxicillin', 'एमोक्सिसिलिन': 'amoxicillin', 'पैंटोप्राजोल': 'pantoprazole', 'पैन': 'pan',
  'मेटफॉर्मिन': 'metformin', 'मेटफार्मिन': 'metformin', 'एम्लोडिपिन': 'amlodipine', 'अम्लोडिपिन': 'amlodipine',
  'ओआरएस': 'ors', 'आइबुप्रोफेन': 'ibuprofen', 'इबुप्रोफेन': 'ibuprofen', 'ओमेप्राजोल': 'omeprazole', 'रैनिटिडीन': 'ranitidine',
};

const ENGLISH_NUMBERS = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fourteen: 14, fifteen: 15, twenty: 20, thirty: 30,
};
// Hindi number words are only converted next to a unit ("do baar"), because
// words like "do" and "das" are also ordinary words and surnames.
const HINDI_NUMBERS = {
  ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, chhah: 6, chah: 6, cheh: 6,
  saat: 7, sat: 7, aath: 8, aat: 8, nau: 9, das: 10, dus: 10, gyarah: 11, barah: 12, pandrah: 15, bees: 20, tees: 30,
};
const UNIT_WORDS = new Set([
  'goli', 'goliyan', 'goliya', 'tablet', 'tablets', 'tab', 'tabs', 'capsule', 'capsules', 'cap', 'caps',
  'baar', 'bar', 'dafa', 'time', 'times', 'din', 'dino', 'dinon', 'day', 'days', 'hafte', 'hafta', 'hafton',
  'week', 'weeks', 'mahine', 'mahina', 'month', 'months', 'saal', 'sal', 'years', 'year', 'chammach', 'spoon',
  'spoons', 'teaspoon', 'teaspoons', 'tsp', 'ml', 'boond', 'drop', 'drops', 'ghante', 'hours', 'hour', 'puff',
  'puffs', 'sachet', 'sachets', 'packet', 'packets', 'unit', 'units',
]);
const AGE_WORDS = new Set(['age', 'aged', 'umar', 'umra', 'umr']);
const FORM_WORDS = new Set(['tablet', 'tab', 'capsule', 'cap', 'syrup', 'syp', 'injection', 'inj', 'drops', 'ointment', 'cream', 'gel', 'lotion', 'inhaler', 'sachet', 'dawa', 'dawai']);
const CONNECTORS = new Set(['aur', 'and', 'then', 'also', 'phir', 'plus', 'give', 'start', 'add', 'dena', 'den', 'de', 'ko', 'with', 'saath', ',']);
const DOSING_WORDS = new Set([
  'once', 'twice', 'thrice', 'od', 'bd', 'bid', 'tds', 'tid', 'qid', 'qds', 'hs', 'sos', 'prn', 'daily', 'roz', 'rozana',
  'din', 'day', 'days', 'subah', 'shaam', 'raat', 'dopahar', 'morning', 'evening', 'night', 'afternoon', 'after', 'before',
  'for', 'khane', 'khana', 'khali', 'at', 'in', 'har', 'every', 'when', 'as', 'if', 'mg', 'ml', 'mcg', 'times', 'baar',
  'empty', 'bedtime', 'zaroorat', 'jarurat', 'continue', 'weekly', 'mein', 'me', 'a', 'per', 'x',
]);
// Words that must never be fuzzy-matched to a medicine.
const STOP_WORDS = new Set(`patient patients name naam age aged umar years year saal male female mahila purush fever cough cold
 headache ache aches pain pains vomiting loose motion motions weakness throat stomach chest body back knee joint diabetes
 diabetic sugar pressure hypertension infection allergy allergic itching burning urine acidity gastric nausea dizziness
 swelling breathing breathlessness asthma wheeze wheezing rashes injury wound since history complains complaining complaint
 complaints diagnosis diagnosed impression review follow followup visit after before food meal meals morning evening night
 afternoon bedtime daily twice thrice times tablet tablets capsule capsules syrup injection drops ointment cream sachet
 packet spoon teaspoon water plenty drink drinking rest avoid advice advised advise continue check sugar blood report test
 tests there their which about every hours empty stomach breakfast lunch dinner needed required weeks months later again
 bukhar khansi dard badan kamzori chakkar sardi zukam jukam ulti dast khane khana subah shaam dopahar zaroorat hafte
 mahine dikhayen dikhana paani zyada piyen aaram karen parhez thanda garam pehle saath liye wapas dobara give start
 should please normal severe mild moderate chronic acute right left lower upper viral bacterial running nose sneezing
 fatigue tiredness appetite sleep stress anxiety thyroid cholesterol kidney liver heart cardiac lungs sinus migraine
 gastritis diarrhoea diarrhea constipation typhoid malaria dengue anaemia anemia urinary tract respiratory illness
 complain present presenting having doctor clinic hospital month week today tomorrow yesterday`.split(/\s+/));

const SYMPTOM_GLOSSARY = [
  [/\bsir (?:mein |me )?dard\b/g, 'headache'], [/\bpet (?:mein |me )?dard\b/g, 'stomach pain'], [/\bbadan (?:mein |me )?dard\b/g, 'body ache'],
  [/\bgale (?:mein |me )?dard\b/g, 'throat pain'], [/\bgala kharab\b/g, 'sore throat'], [/\bkamar (?:mein |me )?dard\b/g, 'back pain'],
  [/\bseene (?:mein |me )?dard\b/g, 'chest pain'], [/\bsaans (?:lene mein |ki )?(?:taklif|dikkat|takleef)\b/g, 'breathlessness'],
  [/\bkhansi\b/g, 'cough'], [/\bbukhar\b/g, 'fever'], [/\bulti\b/g, 'vomiting'], [/\bdast\b/g, 'loose motions'],
  [/\bkamzori\b/g, 'weakness'], [/\bchakkar\b/g, 'dizziness'], [/\b(?:sardi|zukam|jukam)\b/g, 'cold'], [/\bkhujli\b/g, 'itching'],
  [/\bjalan\b/g, 'burning'], [/\bsujan\b/g, 'swelling'], [/\bkabz\b/g, 'constipation'], [/\bdard\b/g, 'pain'], [/\baur\b/g, 'and'],
];

const ADVICE_RE = /\b(advice|advise|advised|salah|aaram|rest|paani|water|fluids?|drink|piyen|piye|pina|avoid|parhez|diet|bhap|steam|garara|gargle|exercise|walk|neend|oily|spicy|tala|thanda|garam|namak|salt|cheeni|smoking|alcohol|sharab|hydrat\w*|light food|halka khana|khichdi|mask|test|x ?ray|report|blood sugar|bp check|monitor)\b/;

// ---------------------------------------------------------------------------
// Medicine index: exact aliases plus single-word fuzzy candidates
// ---------------------------------------------------------------------------

function keyOf(str) {
  return String(str).toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/(\d)([a-z])/g, '$1 $2').replace(/([a-z])(\d)/g, '$1 $2').replace(/\s+/g, ' ').trim();
}

/** Rough phonetic key so "setrizine" and "cetirizine" land close together. */
function phonetic(word) {
  return word.toLowerCase()
    .replace(/ph/g, 'f').replace(/th/g, 't').replace(/ck/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k')
    .replace(/z/g, 's').replace(/j/g, 's').replace(/y/g, 'i').replace(/q/g, 'k').replace(/x/g, 'ks')
    .replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/(.)\1+/g, '$1').replace(/e$/, '');
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = cur;
  }
  return prev[b.length];
}

const ALIAS_INDEX = new Map();
const FUZZY_CANDIDATES = [];
let MAX_ALIAS_TOKENS = 1;
for (const med of MEDICINES) {
  for (const raw of [med.name, ...med.aliases]) {
    const key = keyOf(raw);
    if (!key) continue;
    if (!ALIAS_INDEX.has(key)) ALIAS_INDEX.set(key, med);
    MAX_ALIAS_TOKENS = Math.max(MAX_ALIAS_TOKENS, key.split(' ').length);
    if (/^[a-z]{5,}$/.test(key)) FUZZY_CANDIDATES.push({ key, phon: phonetic(key), med });
  }
}

function findMedicineByName(name) {
  return ALIAS_INDEX.get(keyOf(name)) || null;
}

/** Fuzzy match one spoken word to a medicine. Returns null unless confident. */
function fuzzyMedicine(word) {
  if (!/^[a-z]{5,}$/.test(word) || STOP_WORDS.has(word)) return null;
  const limit = word.length >= 11 ? 3 : word.length >= 8 ? 2 : 1;
  const phon = phonetic(word);
  let best = null;
  let second = Infinity;
  for (const c of FUZZY_CANDIDATES) {
    if (Math.abs(c.key.length - word.length) > limit) continue;
    if (c.phon[0] !== phon[0]) continue;
    const d = Math.min(levenshtein(word, c.key), levenshtein(phon, c.phon));
    if (d > limit) continue;
    if (!best || d < best.distance) {
      if (best && best.med !== c.med) second = best.distance;
      best = { med: c.med, distance: d };
    } else if (c.med !== best.med) {
      second = Math.min(second, d);
    }
  }
  // Two different medicines equally close: too risky, let the doctor decide.
  if (best && second <= best.distance) return null;
  return best;
}

// ---------------------------------------------------------------------------
// Normalisation
// ---------------------------------------------------------------------------

const DEV_INDEX = {};
const normDev = (w) => w.replace(/़/g, '').replace(/ँ/g, 'ं');
for (const [k, v] of Object.entries(DEVANAGARI_WORDS)) DEV_INDEX[normDev(k)] = v;

function normalizeText(text) {
  let s = String(text || '').normalize('NFC');
  s = s.replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d)));
  s = s.replace(/[।॥]/g, ' | ');
  s = s.replace(/[ऀ-ॿ]+/g, (w) => {
    const hit = DEV_INDEX[normDev(w)];
    return hit !== undefined ? ` ${hit} ` : w;
  });
  s = s.toLowerCase();
  s = s.replace(/\b(o\.d|b\.d|t\.d\.s|q\.i\.d|s\.o\.s|h\.s|b\.i\.d|t\.i\.d)\.?(?=\s|,|$)/g, (x) => x.replace(/\./g, ''));
  s = s.replace(/\bc\/o\b/g, ' complains of ').replace(/\by\/o\b/g, ' years old ');
  s = s.replace(/\bone and (?:a )?half\b/g, '1.5').replace(/\bdedh\b/g, '1.5').replace(/\b(?:dhai|adhai)\b/g, '2.5');
  s = s.replace(/\b(?:half|aadha|aadhi|adha|adhi)\b/g, '1/2');
  s = s.replace(/[\r\n;?!]+/g, ' | ').replace(/\.(?!\d)/g, ' | ');
  s = s.replace(/,/g, ' , ');
  s = s.replace(/[:()"'`\[\]{}]/g, ' ').replace(/[-–—_+&]/g, ' ');
  s = s.replace(/(?<!\d)\/|\/(?!\d)/g, ' ');
  s = s.replace(/(\d)([a-z])/g, '$1 $2').replace(/([a-z])(\d)/g, '$1 $2');
  const tokens = s.split(/\s+/).filter(Boolean);
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (Object.prototype.hasOwnProperty.call(ENGLISH_NUMBERS, t)) {
      tokens[i] = String(ENGLISH_NUMBERS[t]);
    } else if (Object.prototype.hasOwnProperty.call(HINDI_NUMBERS, t) && (UNIT_WORDS.has(tokens[i + 1]) || AGE_WORDS.has(tokens[i - 1]))) {
      tokens[i] = String(HINDI_NUMBERS[t]);
    }
  }
  return tokens.join(' ');
}

const titleCase = (s) => s.replace(/(^|\s)(\S)/g, (_, a, b) => a + b.toUpperCase());
const sentenceCase = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const plural = (n, word) => (Number(n) > 1 ? `${word}s` : word);

// ---------------------------------------------------------------------------
// Field rules (strength, dose, frequency, timing, duration)
// ---------------------------------------------------------------------------

const DOSE_RE = /(\d+(?:\.\d+)?|1\/2)\s*(tablets?|tabs?|goliyan|goliya|goli|capsules?|caps?|ml|chammach|teaspoons?|tablespoons?|spoons?|tsp|drops?|boond|puffs?|sachets?|packets?|pouch|units?)\b/;
const DURATION_RE = /\b(?:for |x |upto |up to )?(\d+)\s*(days?|din|dino|dinon|weeks?|hafte|hafta|hafton|months?|mahine|mahina)\b(?!\s*(?:baad|bad|ke baad|later|mein|me)\b)(?:\s*(?:tak|ke liye))?/;
const CONTINUE_RE = /\b(continue|continued|jaari|jari|long term|lifelong|regularly)\b/;
const FREQ_SOS_RE = /\b(?:sos|prn|when (?:needed|required)|as (?:needed|required)|if (?:needed|required)|(?:zaroorat|jarurat) (?:padne |hone )?par|jab (?:zaroorat|jarurat) ho)\b/;
const FREQ_WEEKLY_RE = /\b(?:once (?:a|per|in a) week|weekly|(?:hafte|week) (?:mein|me) 1 (?:baar|bar)|1 time a week)\b/;
const FREQ_HOURS_RE = /\b(?:every|har)\s*(\d+)\s*(?:hours?|hourly|hrs?|ghante)(?: mein| me)?\b/;
const FREQ_TIMES_RE = /\b(?:din (?:mein|me|main) |roz |daily |a day )?(\d+)\s*(?:times?|baar|bar|dafa)\b(?:\s*(?:a|per|in a|ek)\s*(?:day|din)|\s*daily|\s*roz|\s*din (?:mein|me))?/;
const FREQ_WORD_RE = /\b(once|twice|thrice)\b(?:\s*(?:a|per|in a)\s*day|\s*daily)?/;
const FREQ_ABBR_RE = /\b(od|qd|bd|bid|bds|tds|tid|qid|qds|hs)\b/;
const FREQ_TRIPLE_RE = /\b(?:subah|morning)(?: ,)? (?:dopahar|afternoon)(?: ,)? (?:aur |and )?(?:shaam|raat|evening|night)\b/;
const FREQ_PAIR_RE = /\b(?:subah|morning)(?: aur| and| ,)? (shaam|raat|evening|night)\b/;
const FREQ_DAILY_RE = /\b(?:daily|roz|rozana|every day|everyday|har din|har roz|pratidin)\b/;

const TIME_NIGHT_RE = /\b(?:at |in the )?(?:night|bedtime|bed time)\b|\braat(?: ko| mein| me)?\b|\bsote (?:samay|waqt|time)\b|\bsone se pehle\b/;
const TIME_MORNING_RE = /\b(?:in the |every )?morning\b|\bsubah\b|\bsavere\b/;
const TIME_EVENING_RE = /\b(?:in the )?evening\b|\bshaam(?: ko)?\b/;
const TIME_AFTERNOON_RE = /\b(?:in the )?afternoon\b|\bdopahar(?: ko| mein)?\b/;
const MEAL_AFTER_RE = /\b(?:after|post) (?:food|meals?|eating|lunch|dinner|breakfast)\b|\b(?:khana |khaana )?(?:khane|khaane|bhojan|nashte|naashte) ke (?:baad|bad)\b/;
const MEAL_BEFORE_RE = /\bbefore (?:food|meals?|eating|lunch|dinner|breakfast)\b|\b(?:khana |khaana )?(?:khane|khaane|bhojan|nashte) (?:se|ke) (?:pehle|pahle)\b/;
const MEAL_EMPTY_RE = /\b(?:on (?:an )?)?empty stomach\b|\bkhali pet\b/;
const MEAL_WITH_RE = /\bwith (?:food|meals?)\b|\b(?:khane|khana) ke saath\b/;

function frequencyLabel(n) {
  const count = Number(n);
  if (count === 1) return 'Once a day';
  if (count === 2) return 'Twice a day';
  if (count === 3) return 'Three times a day';
  if (count === 4) return 'Four times a day';
  return `${count} times a day`;
}

function hasDosing(str) {
  return DOSE_RE.test(str) || DURATION_RE.test(str) || FREQ_TIMES_RE.test(str) || FREQ_WORD_RE.test(str)
    || FREQ_ABBR_RE.test(str) || FREQ_SOS_RE.test(str) || FREQ_HOURS_RE.test(str) || FREQ_DAILY_RE.test(str);
}

/**
 * Pull strength, dose, frequency, timing and duration out of the words that
 * follow a medicine name. Matched text is blanked so one number is never used
 * twice; whatever is left after the last match is returned as `tail`.
 */
function parseFields(str, med) {
  let work = ` ${str} `;
  let lastEnd = 0;
  const out = { strength: '', dose: '', frequency: '', timing: '', duration: '', notes: [] };
  const blank = (index, length) => {
    work = work.slice(0, index) + ' '.repeat(length) + work.slice(index + length);
    lastEnd = Math.max(lastEnd, index + length);
  };
  const take = (re) => {
    const hit = re.exec(work);
    if (hit) blank(hit.index, hit[0].length);
    return hit;
  };
  const unit = (med && med.unit) || 'mg';
  const fmtUnit = (u) => (u === 'gm' ? 'g' : u === 'iu' ? 'IU' : u);

  // Strength: a number right after the name, unless it is clearly a dose or duration.
  const lead = /^\s*(\d+(?:\.\d+)?)(?:\s*(mg|mcg|gm|g|iu|ml)\b)?/.exec(work);
  if (lead) {
    const after = /^\s*([a-z]+)(?:\s+([a-z]+))?/.exec(work.slice(lead[0].length));
    const next = after ? after[1] : '';
    const dayThenMein = after && /^(din|day)$/.test(next) && /^(mein|me|main)$/.test(after[2] || '');
    let isStrength;
    if (lead[2]) isStrength = lead[2] !== 'ml';
    else if (UNIT_WORDS.has(next) && !dayThenMein) isStrength = false;
    else isStrength = true;
    if (isStrength) {
      out.strength = `${lead[1]} ${lead[2] ? fmtUnit(lead[2]) : unit}`;
      blank(0, lead[0].length);
    }
  }
  if (!out.strength) {
    const any = take(/(\d+(?:\.\d+)?)\s*(mg|mcg|gm|g|iu)\b/);
    if (any) out.strength = `${any[1]} ${fmtUnit(any[2])}`;
  }

  // Frequency
  let timeOfDay = '';
  let hit;
  if (take(FREQ_SOS_RE)) out.frequency = 'When needed';
  if (!out.frequency && take(FREQ_WEEKLY_RE)) out.frequency = 'Once a week';
  if (!out.frequency && (hit = take(FREQ_HOURS_RE))) {
    const hours = Number(hit[1]);
    out.frequency = hours > 0 && 24 % hours === 0 && 24 / hours <= 4 ? frequencyLabel(24 / hours) : `Every ${hours} hours`;
  }
  if (!out.frequency && (hit = take(FREQ_TIMES_RE))) out.frequency = frequencyLabel(hit[1]);
  if (!out.frequency && (hit = take(FREQ_WORD_RE))) out.frequency = frequencyLabel({ once: 1, twice: 2, thrice: 3 }[hit[1]]);
  if (!out.frequency && (hit = take(FREQ_ABBR_RE))) {
    const code = hit[1];
    if (code === 'hs') { out.frequency = 'Once a day'; timeOfDay = 'At night'; }
    else out.frequency = frequencyLabel({ od: 1, qd: 1, bd: 2, bid: 2, bds: 2, tds: 3, tid: 3, qid: 4, qds: 4 }[code]);
  }
  if (!out.frequency && take(FREQ_TRIPLE_RE)) { out.frequency = 'Three times a day'; timeOfDay = 'Morning, afternoon and night'; }
  if (!out.frequency && (hit = take(FREQ_PAIR_RE))) {
    out.frequency = 'Twice a day';
    timeOfDay = /raat|night/.test(hit[1]) ? 'Morning and night' : 'Morning and evening';
  }
  if (!out.frequency && take(FREQ_DAILY_RE)) out.frequency = 'Once a day';
  take(FREQ_DAILY_RE); // "twice daily": swallow a leftover "daily"

  // Dose
  if ((hit = take(DOSE_RE))) {
    const n = hit[1];
    const count = n === '1/2' ? 0.5 : Number(n);
    const u = hit[2];
    if (/^(tab|goli)/.test(u)) out.dose = `${n} ${plural(count, 'tablet')}`;
    else if (/^cap/.test(u)) out.dose = `${n} ${plural(count, 'capsule')}`;
    else if (u === 'ml') out.dose = `${n} ml`;
    else if (/^tablespoon/.test(u)) out.dose = `${n} ${plural(count, 'tablespoon')}`;
    else if (/^(chammach|teaspoon|spoon|tsp)/.test(u)) out.dose = `${n} ${plural(count, 'teaspoon')}`;
    else if (/^(drop|boond)/.test(u)) out.dose = `${n} ${plural(count, 'drop')}`;
    else if (/^puff/.test(u)) out.dose = `${n} ${plural(count, 'puff')}`;
    else if (/^(sachet|packet|pouch)/.test(u)) out.dose = `${n} ${plural(count, 'sachet')}`;
    else out.dose = `${n} ${plural(count, 'unit')}`;
  }

  // Timing: time of day plus relation to food
  if (!timeOfDay) {
    if (take(TIME_NIGHT_RE)) timeOfDay = 'At night';
    else if (take(TIME_MORNING_RE)) timeOfDay = 'Morning';
    else if (take(TIME_EVENING_RE)) timeOfDay = 'Evening';
    else if (take(TIME_AFTERNOON_RE)) timeOfDay = 'Afternoon';
  }
  let meal = '';
  if (take(MEAL_AFTER_RE)) meal = 'After food';
  else if (take(MEAL_BEFORE_RE)) meal = 'Before food';
  else if (take(MEAL_EMPTY_RE)) meal = 'Empty stomach';
  else if (take(MEAL_WITH_RE)) meal = 'With food';
  out.timing = timeOfDay && meal ? `${timeOfDay}, ${meal.toLowerCase()}` : timeOfDay || meal;
  if (!out.frequency && /^(At night|Morning|Evening|Afternoon)$/.test(timeOfDay)) out.frequency = 'Once a day';

  // Duration
  if ((hit = take(DURATION_RE))) {
    const n = Number(hit[1]);
    const u = hit[2];
    if (/^(day|din)/.test(u)) out.duration = `${n} ${plural(n, 'day')}`;
    else if (/^(week|haft)/.test(u)) out.duration = `${n} ${plural(n, 'week')}`;
    else out.duration = `${n} ${plural(n, 'month')}`;
  } else if (take(CONTINUE_RE)) {
    out.duration = 'Continue';
  }

  // Default dose for solid forms, said openly in the note so the doctor can check it.
  if (!out.dose && med && out.frequency && /^(tablet|capsule|sachet)$/.test(med.form)) {
    out.dose = `1 ${med.form}`;
    out.notes.push(`Dose not spoken, assumed 1 ${med.form}`);
  }
  out.tail = work.slice(lastEnd).trim();
  return out;
}

// ---------------------------------------------------------------------------
// Dose arithmetic and warnings
// ---------------------------------------------------------------------------

/** Doses per day for a frequency string, or null when it cannot be known. */
function freqPerDay(frequency) {
  const f = String(frequency || '').toLowerCase().trim();
  if (!f) return null;
  if (/when needed|as needed|sos|prn/.test(f)) return null;
  if (/week/.test(f)) return 1 / 7;
  const hours = /every\s*(\d+)\s*h/.exec(f);
  if (hours && Number(hours[1]) > 0) return 24 / Number(hours[1]);
  const times = /(\d+)\s*(?:times|x|baar)/.exec(f);
  if (times) return Number(times[1]);
  if (/\b(four|qid|qds)\b/.test(f)) return 4;
  if (/\b(three|thrice|tds|tid)\b/.test(f)) return 3;
  if (/\b(twice|two|bd|bid)\b/.test(f)) return 2;
  if (/\b(once|one|od|daily|hs)\b/.test(f)) return 1;
  return null;
}

function strengthMg(strength) {
  const hit = /(\d+(?:\.\d+)?)\s*(mg|mcg|g)\b/i.exec(String(strength || ''));
  if (!hit) return null;
  const n = Number(hit[1]);
  const u = hit[2].toLowerCase();
  return u === 'g' ? n * 1000 : u === 'mcg' ? n / 1000 : n;
}

function doseCount(dose) {
  const hit = /^\s*(\d+(?:\.\d+)?|1\/2)\s*(tablet|capsule)/i.exec(String(dose || ''));
  if (!hit) return null;
  return hit[1] === '1/2' ? 0.5 : Number(hit[1]);
}

/** Safety warnings for a prescription. Used after parsing and again after edits. */
function computeWarnings(prescription) {
  const warnings = [];
  const add = (level, message, medicineIndex) => warnings.push({ level, message, medicineIndex: medicineIndex === undefined ? null : medicineIndex });
  const p = prescription || {};
  const meds = Array.isArray(p.medicines) ? p.medicines : [];
  if (!p.patient || !p.patient.name) add('warn', 'Patient name was not heard. Please enter it.');
  if (!meds.length) add('warn', 'No medicine was recognised in the dictation.');
  const seen = new Map();
  meds.forEach((med, i) => {
    const label = med.name || `Medicine ${i + 1}`;
    if (med.unclear) {
      add('warn', `"${label}" was not recognised. Please check the medicine name.`, i);
    } else {
      const key = keyOf(med.name);
      if (seen.has(key)) add('warn', `${label} appears twice (rows ${seen.get(key) + 1} and ${i + 1}).`, i);
      else seen.set(key, i);
    }
    if (!med.frequency) add('warn', `Frequency not heard for ${label}.`, i);
    const known = med.unclear ? null : findMedicineByName(med.name);
    const mg = strengthMg(med.strength);
    const count = doseCount(med.dose);
    const perDay = freqPerDay(med.frequency);
    if (known && known.maxDailyMg && mg && count && perDay && perDay >= 1) {
      const total = mg * count * perDay;
      if (total > known.maxDailyMg) {
        const pretty = (x) => (x >= 1000 ? `${Math.round(x / 100) / 10} g` : `${x} mg`);
        add('danger', `${known.name}: ${pretty(total)} per day is above the usual adult maximum of ${pretty(known.maxDailyMg)} per day.`, i);
      }
    }
    if (known && mg && known.strengths.length && !known.strengths.includes(mg) && known.unit === 'mg') {
      add('warn', `${known.name} ${med.strength} is not a usual strength (${known.strengths.join(', ')} mg). Please check.`, i);
    }
    const days = /(\d+)\s*(day|week|month)/i.exec(med.duration || '');
    if (days) {
      const total = Number(days[1]) * (/week/i.test(days[2]) ? 7 : /month/i.test(days[2]) ? 30 : 1);
      if (total > 90) add('warn', `${label}: duration of ${med.duration} is unusually long.`, i);
    }
  });
  const age = p.patient ? p.patient.age : null;
  if (typeof age === 'number' && age < 12 && meds.length) add('warn', `Child patient (${age} years): please verify weight-based doses.`);
  return warnings;
}

// ---------------------------------------------------------------------------
// Shape helpers
// ---------------------------------------------------------------------------

function todayIST() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

function addDays(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const str = (v) => (v === null || v === undefined ? '' : String(v).trim());

/** Coerce anything (request body, AI output) into the exact prescription shape. */
function normalizePrescription(input) {
  const p = input && typeof input === 'object' ? input : {};
  const patient = p.patient && typeof p.patient === 'object' ? p.patient : {};
  const ageNum = patient.age === '' || patient.age === null || patient.age === undefined ? NaN : Number(patient.age);
  const gender = str(patient.gender).toUpperCase().charAt(0);
  const out = {
    lang: str(p.lang) || 'en',
    transcript: str(p.transcript),
    doctor: str(p.doctor),
    clinic: str(p.clinic),
    patient: {
      name: str(patient.name),
      age: Number.isFinite(ageNum) && ageNum >= 0 && ageNum < 130 ? ageNum : null,
      gender: gender === 'M' || gender === 'F' ? gender : '',
    },
    complaints: str(p.complaints),
    diagnosis: str(p.diagnosis),
    medicines: (Array.isArray(p.medicines) ? p.medicines : []).filter((x) => x && typeof x === 'object').map((x) => ({
      name: str(x.name), strength: str(x.strength), dose: str(x.dose), frequency: str(x.frequency),
      timing: str(x.timing), duration: str(x.duration), unclear: Boolean(x.unclear), note: str(x.note),
    })),
    advice: str(p.advice),
    followUp: str(p.followUp),
    followUpDate: /^\d{4}-\d{2}-\d{2}$/.test(str(p.followUpDate)) ? str(p.followUpDate) : '',
  };
  if (p.id !== undefined && p.id !== null) out.id = p.id;
  if (p.createdAt) out.createdAt = str(p.createdAt);
  if (p.confirmed !== undefined) out.confirmed = p.confirmed === true;
  return out;
}

// ---------------------------------------------------------------------------
// Patient header and follow-up
// ---------------------------------------------------------------------------

const NAME_WORD = '[a-z\\u0900-\\u097f]+';
const NAME_RE = new RegExp(
  `\\b(?:patient(?: ka)?(?: name| naam)?(?: is| hai)?|mareez(?: ka naam)?|marij(?: ka naam)?|naam|name(?: is)?|mr|mrs|ms|shri|shrimati|smt)\\s+(${NAME_WORD}(?:\\s+${NAME_WORD}){0,3}?)(?=\\s*(?:,|\\||$|\\d|age\\b|aged\\b|umar\\b|umra\\b|umr\\b|male\\b|female\\b|mahila\\b|purush\\b|ko\\b|has\\b|with\\b|complain|presenting\\b|is\\b|ki\\b|ka\\b))`
);
const NAME_LOOSE_RE = new RegExp(`\\b(?:patient|mareez|marij|naam|name)\\s+(${NAME_WORD})(?:\\s+(${NAME_WORD}))?`);
const NAME_START_RE = new RegExp(`^\\s*(${NAME_WORD}(?:\\s+${NAME_WORD}){0,2}?)\\s*,?\\s*(?=(?:age\\b|aged\\b|umar\\b|\\d{1,3}\\s*(?:years?|yrs?|saal|sal)\\b|male\\b|female\\b))`);
const AGE_RE = /\b(?:age|aged|umar|umra|umr)\s*(?:is|hai)?\s*(\d{1,3})\s*(?:years?(?: old)?|yrs?|saal|sal)?/;
const AGE_LOOSE_RE = /\b(\d{1,3})\s*(?:years?(?: old)?|yrs?|yr|saal|sal)\b(?:\s*(?:ka|ki|ke|old))?/;
const FEMALE_RE = /\b(?:female|woman|lady|mahila|aurat|ladki|girl|stree)\b|\b(?:gender|sex) f\b/;
const MALE_RE = /\b(?:male|man|purush|aadmi|ladka|boy|gentleman)\b|\b(?:gender|sex) m\b/;
const DIAGNOSIS_RE = /\b(?:diagnosis|diagnosed (?:with|as)|impression|nidaan)\s*(?:is|hai)?\s*([^|]+)/;
const HEADER_FILLER_RE = /\b(?:patient|mareez|marij|complains? of|complaining of|complaints?|presenting with|presents with|suffering from|has|having|ki shikayat|shikayat|taklif|takleef|hai|hain|ho raha hai|se pareshan|ko)\b/g;

const FOLLOW_UNITS = '(days?|din|dino|dinon|weeks?|hafte|hafta|months?|mahine|mahina)';
const FOLLOW_EN_RE = new RegExp(`\\b(?:review|follow ?up|followup|come back|come again|revisit|recheck|next visit|check ?up|dobara dikhayen|wapas aayen)\\b[a-z ]{0,18}?(\\d+)\\s*${FOLLOW_UNITS}\\b(?:\\s*(?:baad|bad|later))?`);
const FOLLOW_HI_RE = new RegExp(`\\b(?:after )?(\\d+)\\s*${FOLLOW_UNITS}\\s*(?:ke )?(?:baad|bad|later)?\\s*(?:phir se |wapas |dobara |phir )?(?:dikhayen|dikhaye|dikhana|dikhaiye|dikhao|aana|aayen|aaiye|aaye|milen|milna|miliye|review|follow ?up|check ?up|wapas aana|dobara aana)\\b`);

function extractFollowUp(s) {
  const hit = FOLLOW_EN_RE.exec(s) || FOLLOW_HI_RE.exec(s);
  if (!hit) return { rest: s, followUp: '', followUpDate: '' };
  const n = Number(hit[1]);
  const u = hit[2];
  const isWeek = /^(week|haft)/.test(u);
  const isMonth = /^(month|mahin)/.test(u);
  const label = isWeek ? plural(n, 'week') : isMonth ? plural(n, 'month') : plural(n, 'day');
  const days = n * (isWeek ? 7 : isMonth ? 30 : 1);
  return {
    rest: `${s.slice(0, hit.index)} | ${s.slice(hit.index + hit[0].length)}`,
    followUp: `After ${n} ${label}`,
    followUpDate: addDays(todayIST(), days),
  };
}

function extractName(s) {
  const usable = (w) => w && !STOP_WORDS.has(w) && !ALIAS_INDEX.has(w) && !AGE_WORDS.has(w) && !/^\d/.test(w);
  let hit = NAME_RE.exec(s);
  if (hit && hit[1].split(' ').every(usable)) {
    const start = hit.index + hit[0].length - hit[1].length;
    return { name: titleCase(hit[1]), rest: `${s.slice(0, start)} §name ${s.slice(start + hit[1].length)}` };
  }
  hit = NAME_LOOSE_RE.exec(s);
  if (hit && usable(hit[1])) {
    const words = usable(hit[2]) && !fuzzyMedicine(hit[2]) ? [hit[1], hit[2]] : [hit[1]];
    const name = words.join(' ');
    const start = s.indexOf(name, hit.index);
    return { name: titleCase(name), rest: `${s.slice(0, start)} §name ${s.slice(start + name.length)}` };
  }
  hit = NAME_START_RE.exec(s);
  if (hit && hit[1].split(' ').every(usable)) {
    return { name: titleCase(hit[1]), rest: ` §name ${s.slice(hit.index + hit[1].length + (hit[0].length - hit[0].trimStart().length))}` };
  }
  return { name: '', rest: s };
}

function parseHeader(header) {
  let h = ` ${header} `;
  const info = { age: null, gender: '', complaints: '', diagnosis: '' };
  let hit = AGE_RE.exec(h) || AGE_LOOSE_RE.exec(h);
  if (hit) {
    const age = Number(hit[1]);
    if (age < 130) info.age = age;
    h = h.replace(hit[0], ' , ');
  }
  if ((hit = FEMALE_RE.exec(h))) { info.gender = 'F'; h = h.replace(hit[0], ' , '); }
  else if ((hit = MALE_RE.exec(h))) { info.gender = 'M'; h = h.replace(hit[0], ' , '); }
  if ((hit = DIAGNOSIS_RE.exec(h))) {
    info.diagnosis = sentenceCase(translateSymptoms(hit[1].replace(/[,|]/g, ' ').replace(/\s+/g, ' ').trim()));
    h = h.replace(hit[0], ' | ');
  }
  h = h.replace(/§name/g, ' , ').replace(HEADER_FILLER_RE, ' ');
  const pieces = translateSymptoms(h).split(/[|,]/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
  info.complaints = sentenceCase(pieces.join(', '));
  return info;
}

function translateSymptoms(text) {
  let out = text;
  for (const [re, en] of SYMPTOM_GLOSSARY) out = out.replace(re, en);
  return out;
}

// ---------------------------------------------------------------------------
// Medicine anchors and segments
// ---------------------------------------------------------------------------

const isNumberToken = (t) => /^(\d+(?:\.\d+)?|1\/2)$/.test(t || '');

function matchAt(tokens, i) {
  for (let n = Math.min(MAX_ALIAS_TOKENS, tokens.length - i); n >= 1; n--) {
    const slice = tokens.slice(i, i + n);
    if (slice.includes('|') || slice.includes(',') || slice.includes('§name')) continue;
    const key = slice.join(' ');
    const med = ALIAS_INDEX.get(key);
    if (!med) continue;
    // "pan 40" / "dolo 650": leave the number for the strength rule.
    const last = slice[n - 1];
    const keepNumber = n > 1 && /^\d+$/.test(last) && Number(last) >= 20;
    return { start: i, end: keepNumber ? i + n - 1 : i + n, med, heard: key, fuzzy: false };
  }
  const fuzzy = fuzzyMedicine(tokens[i]);
  if (fuzzy) return { start: i, end: i + 1, med: fuzzy.med, heard: tokens[i], fuzzy: true };
  return null;
}

function findAnchors(tokens) {
  const anchors = [];
  let i = 0;
  while (i < tokens.length) {
    const t = tokens[i];
    if (t === '|' || t === ',' || t === '§name') { i++; continue; }
    const hit = matchAt(tokens, i);
    if (hit) { anchors.push(hit); i = hit.end; continue; }
    // "tablet zyloric 100 ...": a form word followed by an unknown name.
    const next = tokens[i + 1];
    if (FORM_WORDS.has(t) && !isNumberToken(tokens[i - 1]) && /^[a-z]{3,}$/.test(next || '')
      && !DOSING_WORDS.has(next) && !STOP_WORDS.has(next) && !CONNECTORS.has(next) && !matchAt(tokens, i + 1)) {
      let end = i + 2;
      const third = tokens[end];
      if (/^[a-z]{3,}$/.test(third || '') && !DOSING_WORDS.has(third) && !STOP_WORDS.has(third) && !UNIT_WORDS.has(third) && !matchAt(tokens, end)) end++;
      anchors.push({ start: i + 1, end, med: null, heard: tokens.slice(i + 1, end).join(' '), fuzzy: false });
      i = end;
      continue;
    }
    i++;
  }
  return anchors;
}

function cleanChunk(chunk) {
  const words = chunk.split(/\s+/).filter(Boolean);
  while (words.length && (CONNECTORS.has(words[0]) || FORM_WORDS.has(words[0]))) words.shift();
  while (words.length && (CONNECTORS.has(words[words.length - 1]) || FORM_WORDS.has(words[words.length - 1]))) words.pop();
  return words.join(' ');
}

// ---------------------------------------------------------------------------
// Main entry
// ---------------------------------------------------------------------------

function parsePrescription(text, lang) {
  const transcript = String(text || '').trim();
  let s = normalizeText(transcript);
  const follow = extractFollowUp(s);
  s = follow.rest;
  const named = extractName(s);
  s = named.rest;

  const tokens = s.split(/\s+/).filter(Boolean);
  const anchors = findAnchors(tokens);
  const medicines = [];
  const advice = [];

  const pushMedicine = (name, med, fields, extraNotes) => {
    const notes = [...(extraNotes || []), ...fields.notes];
    if (med && !fields.strength && med.strengths.length && med.unit === 'mg') {
      notes.push(`Strength not spoken (usual: ${med.strengths.join(', ')} mg)`);
    }
    medicines.push({
      name, strength: fields.strength, dose: fields.dose, frequency: fields.frequency,
      timing: fields.timing, duration: fields.duration, unclear: !med, note: notes.join('. '),
    });
  };

  // Text that follows a medicine's own details: more medicines, or advice.
  const handleChunk = (raw) => {
    const chunk = cleanChunk(raw.replace(/\|/g, ' '));
    if (!chunk) return;
    if (ADVICE_RE.test(chunk) || !hasDosing(chunk)) { advice.push(chunk); return; }
    const words = chunk.split(' ');
    const nameWords = [];
    while (words.length && nameWords.length < 3 && /^[a-zऀ-ॿ]{3,}$/.test(words[0])
      && !DOSING_WORDS.has(words[0]) && !UNIT_WORDS.has(words[0]) && !CONNECTORS.has(words[0])) {
      nameWords.push(words.shift());
    }
    if (!nameWords.length) {
      const prev = medicines[medicines.length - 1];
      if (prev) prev.note = [prev.note, `Also heard: "${chunk}"`].filter(Boolean).join('. ');
      else advice.push(chunk);
      return;
    }
    const fields = parseFields(words.join(' '), null);
    pushMedicine(titleCase(nameWords.join(' ')), null, fields, ['Not in medicine list, kept as spoken']);
    if (fields.tail) handleChunk(fields.tail);
  };

  // Header: everything before the first medicine.
  const headerTokens = anchors.length ? tokens.slice(0, anchors[0].start) : tokens;
  const headerParts = headerTokens.join(' ').split('|');
  const patientParts = [];
  headerParts.forEach((part, index) => {
    const isPatientPart = index === 0 || /§name|\b(?:age|aged|umar|saal|years?)\b/.test(part);
    if (!isPatientPart && hasDosing(part) && !ADVICE_RE.test(part)) handleChunk(part);
    else patientParts.push(part);
  });
  const header = parseHeader(cleanTrailingForm(patientParts.join(' | ')));

  anchors.forEach((anchor, index) => {
    const end = index + 1 < anchors.length ? anchors[index + 1].start : tokens.length;
    const parts = tokens.slice(anchor.end, end).join(' ').split('|');
    let primary = parts.shift() || '';
    // "Paracetamol 650. One tablet three times a day." keeps reading past the full stop.
    while (parts.length && !hasDosing(primary) && hasDosing(parts[0]) && !ADVICE_RE.test(parts[0])) primary += ` ${parts.shift()}`;
    const fields = parseFields(primary, anchor.med);
    const notes = [];
    if (anchor.med && anchor.fuzzy) notes.push(`Heard "${anchor.heard}", matched to ${anchor.med.name}`);
    else if (anchor.med && anchor.heard !== keyOf(anchor.med.name)) notes.push(`Spoken as "${anchor.heard}"`);
    if (!anchor.med) notes.push('Not in medicine list, kept as spoken');
    pushMedicine(anchor.med ? anchor.med.name : titleCase(anchor.heard), anchor.med, fields, notes);
    [fields.tail, ...parts].forEach(handleChunk);
  });

  const adviceText = advice
    .map((a) => a.replace(/^(?:advice|advise|advised|salah|instructions?|note)\b\s*(?:is|hai)?\s*/, '').replace(/\s*,\s*/g, ', ').replace(/^[,\s]+|[,\s]+$/g, ''))
    .filter(Boolean).map(sentenceCase).join('. ');

  const prescription = normalizePrescription({
    lang: lang === 'hi' || lang === 'hi-IN' ? 'hi' : 'en',
    transcript,
    patient: { name: named.name, age: header.age, gender: header.gender },
    complaints: header.complaints,
    diagnosis: header.diagnosis,
    medicines,
    advice: adviceText,
    followUp: follow.followUp,
    followUpDate: follow.followUpDate,
  });
  return { prescription, warnings: computeWarnings(prescription) };
}

/** Drop a dangling "tablet"/"syrup" left at the end of the header before a known medicine. */
function cleanTrailingForm(header) {
  const words = header.trim().split(/\s+/);
  while (words.length && (FORM_WORDS.has(words[words.length - 1]) || CONNECTORS.has(words[words.length - 1]))) words.pop();
  return words.join(' ');
}

module.exports = {
  parsePrescription, computeWarnings, normalizePrescription, normalizeText, freqPerDay,
  findMedicineByName, fuzzyMedicine, levenshtein, todayIST, addDays,
};
