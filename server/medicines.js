'use strict';
/**
 * RxVoice medicine dictionary.
 * ~95 medicines commonly written in Indian OPDs, with brand names and the
 * spellings speech recognition usually produces for them.
 *
 *   name        generic name shown on the prescription
 *   hi          Devanagari name used when instructions are read aloud
 *   form        default form (decides the default dose unit)
 *   unit        strength unit (mg unless stated)
 *   strengths   usual strengths, used to tell "Paracetamol 650" from "Paracetamol 5 days"
 *   aliases     brands, abbreviations and mis-heard spellings
 *   maxDailyMg  rough adult daily ceiling, used only for a sanity warning
 */

function m(name, form, strengths, aliases, extra) {
  return Object.assign({ name, form, unit: 'mg', strengths, aliases, hi: '', maxDailyMg: null }, extra || {});
}

const MEDICINES = [
  // --- Pain and fever ---
  m('Paracetamol', 'tablet', [125, 250, 500, 650, 1000], ['pcm', 'dolo', 'dolo 650', 'crocin', 'calpol', 'paracip', 'pyrigesic', 'acetaminophen', 'parasitamol', 'paracitamol', 'peracetamol'], { hi: 'पैरासिटामोल', maxDailyMg: 4000 }),
  m('Ibuprofen', 'tablet', [200, 400, 600], ['brufen', 'ibugesic', 'ibuprofin', 'ibubrufen'], { hi: 'आइबुप्रोफेन', maxDailyMg: 2400 }),
  m('Diclofenac', 'tablet', [50, 75, 100], ['voveran', 'diclo', 'diclofenec', 'reactin'], { hi: 'डाइक्लोफेनाक', maxDailyMg: 150 }),
  m('Aceclofenac', 'tablet', [100, 200], ['zerodol', 'hifenac', 'aceclo', 'aceclofenec'], { hi: 'एसिक्लोफेनाक', maxDailyMg: 200 }),
  m('Aceclofenac + Paracetamol', 'tablet', [], ['zerodol p', 'hifenac p', 'aceclo plus']),
  m('Naproxen', 'tablet', [250, 500], ['naprosyn', 'naxdom'], { maxDailyMg: 1250 }),
  m('Tramadol', 'tablet', [50, 100], ['tramazac', 'contramal'], { maxDailyMg: 400 }),
  m('Mefenamic Acid', 'tablet', [250, 500], ['meftal', 'ponstan', 'mefenamic'], { maxDailyMg: 1500 }),
  m('Drotaverine', 'tablet', [40, 80], ['drotin', 'no spa', 'drotaverin'], { maxDailyMg: 240 }),
  m('Dicyclomine', 'tablet', [10, 20], ['cyclopam', 'colimex', 'meftal spas', 'dicyclomin'], { maxDailyMg: 80 }),

  // --- Allergy, cold, cough, breathing ---
  m('Cetirizine', 'tablet', [5, 10], ['cetzine', 'zyrtec', 'okacet', 'alerid', 'cetrizine', 'citrizine', 'setrizine', 'cetirizin'], { hi: 'सेटिरिज़िन', maxDailyMg: 10 }),
  m('Levocetirizine', 'tablet', [5], ['levocet', 'xyzal', 'lcz', 'levocetrizine', 'teczine'], { hi: 'लेवोसेटिरिज़िन', maxDailyMg: 10 }),
  m('Fexofenadine', 'tablet', [120, 180], ['allegra', 'fexova'], { maxDailyMg: 360 }),
  m('Chlorpheniramine', 'tablet', [4], ['cpm', 'piriton', 'chlorpheniramin'], { maxDailyMg: 24 }),
  m('Montelukast', 'tablet', [4, 5, 10], ['montair', 'montek', 'singulair', 'montelukest'], { hi: 'मोंटेलुकास्ट', maxDailyMg: 10 }),
  m('Montelukast + Levocetirizine', 'tablet', [], ['montair lc', 'montek lc', 'montina l', 'levocet m']),
  m('Salbutamol', 'tablet', [2, 4], ['asthalin', 'ventolin', 'albuterol', 'salbutamole']),
  m('Levosalbutamol', 'inhaler', [], ['levolin', 'levosalbutamole']),
  m('Budesonide', 'inhaler', [], ['budecort', 'pulmicort', 'foracort']),
  m('Ambroxol', 'syrup', [], ['mucolite', 'ambrodil', 'ascoril', 'ambroxole']),
  m('Dextromethorphan Cough Syrup', 'syrup', [], ['grilinctus', 'ascoril d', 'tusq', 'dextromethorphan', 'khansi ki syrup', 'khansi ka syrup']),

  // --- Antibiotics and anti-infectives ---
  m('Amoxicillin', 'capsule', [125, 250, 500], ['mox', 'novamox', 'amoxil', 'amoxycillin', 'amoxicilin', 'amoxycilin'], { hi: 'एमोक्सिसिलिन', maxDailyMg: 3000 }),
  m('Amoxicillin + Clavulanate', 'tablet', [375, 625, 1000], ['augmentin', 'clavam', 'moxikind cv', 'amoxyclav', 'amoxiclav', 'co amoxiclav', 'mox cv'], { hi: 'ऑगमेंटिन' }),
  m('Azithromycin', 'tablet', [250, 500], ['azee', 'azithral', 'zithromax', 'azithro', 'azithromycine', 'azithromicin', 'ajithromycin'], { hi: 'एज़िथ्रोमाइसिन', maxDailyMg: 1000 }),
  m('Ciprofloxacin', 'tablet', [250, 500, 750], ['cipro', 'ciplox', 'cifran', 'ciprofloxacine'], { maxDailyMg: 1500 }),
  m('Ofloxacin', 'tablet', [200, 400], ['oflox', 'zanocin', 'ofloxacine'], { maxDailyMg: 800 }),
  m('Ofloxacin + Ornidazole', 'tablet', [], ['o 2', 'oflox oz', 'zenflox oz', 'ornof']),
  m('Levofloxacin', 'tablet', [250, 500, 750], ['levoflox', 'levoquin', 'glevo'], { maxDailyMg: 750 }),
  m('Cefixime', 'tablet', [100, 200, 400], ['taxim o', 'zifi', 'cefix', 'cefixim', 'sefixime'], { hi: 'सेफिक्सिम', maxDailyMg: 400 }),
  m('Cefpodoxime', 'tablet', [100, 200], ['cepodem', 'monocef o', 'cefpodoxim'], { maxDailyMg: 400 }),
  m('Cefuroxime', 'tablet', [250, 500], ['ceftum', 'zocef', 'cefuroxim'], { maxDailyMg: 1000 }),
  m('Doxycycline', 'capsule', [100], ['doxy', 'doxt', 'doxycyclin', 'doxicycline'], { maxDailyMg: 200 }),
  m('Metronidazole', 'tablet', [200, 400], ['flagyl', 'metrogyl', 'metronidazol'], { hi: 'मेट्रोनिडाज़ोल', maxDailyMg: 2400 }),
  m('Nitrofurantoin', 'capsule', [50, 100], ['niftas', 'martifur', 'nitrofurantoine'], { maxDailyMg: 400 }),
  m('Albendazole', 'tablet', [400], ['zentel', 'bandy', 'albendazol'], { hi: 'एल्बेंडाज़ोल', maxDailyMg: 800 }),
  m('Ivermectin', 'tablet', [6, 12], ['ivermectol', 'ivecop', 'ivermectine']),
  m('Fluconazole', 'tablet', [50, 150, 200], ['forcan', 'zocon', 'fluconazol']),
  m('Hydroxychloroquine', 'tablet', [200, 400], ['hcqs', 'hydroxychloroquin'], { maxDailyMg: 400 }),
  m('Artemether + Lumefantrine', 'tablet', [], ['lumerax', 'coartem', 'artemether']),

  // --- Stomach and gut ---
  m('Pantoprazole', 'tablet', [20, 40], ['pan', 'pan 40', 'pantop', 'pantocid', 'pantoprazol', 'pentoprazole'], { hi: 'पैंटोप्राज़ोल', maxDailyMg: 80 }),
  m('Pantoprazole + Domperidone', 'capsule', [], ['pan d', 'pantop d', 'pantocid dsr', 'pan dsr']),
  m('Omeprazole', 'capsule', [20, 40], ['omez', 'ocid', 'omeprazol'], { hi: 'ओमेप्राज़ोल', maxDailyMg: 80 }),
  m('Rabeprazole', 'tablet', [20], ['razo', 'rablet', 'rabicip', 'rabeprazol'], { maxDailyMg: 40 }),
  m('Esomeprazole', 'tablet', [20, 40], ['nexpro', 'esoz', 'sompraz', 'esomeprazol'], { maxDailyMg: 80 }),
  m('Ranitidine', 'tablet', [150, 300], ['rantac', 'zinetac', 'aciloc', 'ranitidin'], { hi: 'रैनिटिडीन', maxDailyMg: 600 }),
  m('Famotidine', 'tablet', [20, 40], ['famocid', 'famotidin'], { maxDailyMg: 80 }),
  m('Domperidone', 'tablet', [10], ['domstal', 'vomistop', 'domperidon'], { hi: 'डोमपेरिडोन', maxDailyMg: 30 }),
  m('Ondansetron', 'tablet', [4, 8], ['emeset', 'ondem', 'vomikind', 'ondansetrone'], { hi: 'ऑनडेनसेट्रॉन', maxDailyMg: 24 }),
  m('Antacid Gel', 'syrup', [], ['digene', 'gelusil', 'mucaine', 'antacid']),
  m('Sucralfate', 'syrup', [], ['sucral', 'sparacid', 'sucralfat']),
  m('ORS', 'sachet', [], ['electral', 'o r s', 'oral rehydration salts', 'oral rehydration solution', 'ors ka ghol'], { hi: 'ओ आर एस का घोल' }),
  m('Zinc', 'tablet', [10, 20], ['zinconia', 'zinc sulphate', 'zinc sulfate'], { hi: 'ज़िंक' }),
  m('Loperamide', 'tablet', [2], ['imodium', 'lopamide', 'eldoper', 'loperamid'], { maxDailyMg: 16 }),
  m('Lactulose', 'syrup', [], ['duphalac', 'looz', 'lactulos']),
  m('Isabgol', 'sachet', [], ['ispaghula', 'sat isabgol', 'naturolax', 'isabgul'], { hi: 'ईसबगोल' }),

  // --- Diabetes ---
  m('Metformin', 'tablet', [250, 500, 850, 1000], ['glycomet', 'glyciphage', 'obimet', 'metformine', 'metfarmin'], { hi: 'मेटफॉर्मिन', maxDailyMg: 2550 }),
  m('Glimepiride', 'tablet', [1, 2, 3, 4], ['amaryl', 'glimy', 'glimisave', 'glimepirid'], { hi: 'ग्लिमेपिराइड', maxDailyMg: 8 }),
  m('Glimepiride + Metformin', 'tablet', [], ['glycomet gp', 'gemer', 'glimisave m', 'glimy m']),
  m('Gliclazide', 'tablet', [30, 40, 60, 80], ['diamicron', 'reclide', 'gliclazid'], { maxDailyMg: 320 }),
  m('Sitagliptin', 'tablet', [25, 50, 100], ['januvia', 'istavel', 'sitagliptine'], { maxDailyMg: 100 }),
  m('Vildagliptin', 'tablet', [50], ['galvus', 'zomelis', 'jalra', 'vildagliptine'], { maxDailyMg: 100 }),
  m('Insulin', 'injection', [], ['mixtard', 'human mixtard', 'actrapid', 'lantus', 'insuline'], { unit: 'units', hi: 'इंसुलिन' }),

  // --- Blood pressure and heart ---
  m('Amlodipine', 'tablet', [2.5, 5, 10], ['amlo', 'amlong', 'amlip', 'stamlo', 'amlokind', 'amlodipin', 'emlodipine'], { hi: 'एम्लोडिपिन', maxDailyMg: 10 }),
  m('Telmisartan', 'tablet', [20, 40, 80], ['telma', 'telmikind', 'tazloc', 'telmisarten'], { hi: 'टेल्मिसार्टन', maxDailyMg: 80 }),
  m('Telmisartan + Amlodipine', 'tablet', [], ['telma am', 'telmikind am']),
  m('Losartan', 'tablet', [25, 50, 100], ['losar', 'repace', 'covance', 'losarten'], { hi: 'लोसार्टन', maxDailyMg: 100 }),
  m('Atenolol', 'tablet', [25, 50, 100], ['aten', 'tenormin', 'betacard', 'atenolole'], { hi: 'एटेनोलोल', maxDailyMg: 100 }),
  m('Metoprolol', 'tablet', [12.5, 25, 50, 100], ['metolar', 'met xl', 'betaloc', 'metoprolole'], { maxDailyMg: 400 }),
  m('Enalapril', 'tablet', [2.5, 5, 10], ['envas', 'enalaprile'], { maxDailyMg: 40 }),
  m('Ramipril', 'tablet', [1.25, 2.5, 5, 10], ['cardace', 'ramistar', 'ramiprile'], { maxDailyMg: 20 }),
  m('Hydrochlorothiazide', 'tablet', [12.5, 25], ['aquazide', 'hctz', 'hydrochlorothiazid'], { maxDailyMg: 50 }),
  m('Furosemide', 'tablet', [20, 40], ['lasix', 'frusemide', 'furosemid']),
  m('Atorvastatin', 'tablet', [5, 10, 20, 40, 80], ['atorva', 'lipitor', 'storvas', 'tonact', 'atorvastatine'], { hi: 'एटोरवास्टेटिन', maxDailyMg: 80 }),
  m('Rosuvastatin', 'tablet', [5, 10, 20, 40], ['rosuvas', 'crestor', 'rozavel', 'rosuvastatine'], { maxDailyMg: 40 }),
  m('Aspirin', 'tablet', [75, 150, 325], ['ecosprin', 'disprin', 'asprin'], { hi: 'एस्पिरिन' }),
  m('Clopidogrel', 'tablet', [75], ['clopilet', 'plavix', 'clopitab', 'clopidogrel'], { maxDailyMg: 300 }),

  // --- Thyroid, steroids ---
  m('Levothyroxine', 'tablet', [12.5, 25, 50, 75, 100, 125, 150], ['thyronorm', 'eltroxin', 'thyrox', 'thyroxine', 'levothyroxin'], { unit: 'mcg', hi: 'थायरोक्सिन' }),
  m('Prednisolone', 'tablet', [5, 10, 20, 40], ['wysolone', 'omnacortil', 'prednisolon'], { maxDailyMg: 60 }),
  m('Dexamethasone', 'tablet', [0.5, 4, 8], ['dexona', 'decadron', 'dexamethason']),
  m('Deflazacort', 'tablet', [6, 12, 30], ['defcort', 'defza']),

  // --- Vitamins and supplements ---
  m('Iron + Folic Acid', 'tablet', [], ['ifa', 'iron folic acid', 'iron tablet', 'iron ki goli', 'ferrous sulphate', 'livogen', 'orofer', 'autrin', 'khoon ki goli'], { hi: 'आयरन की गोली' }),
  m('Folic Acid', 'tablet', [5], ['folvite', 'folic']),
  m('Calcium + Vitamin D3', 'tablet', [500], ['shelcal', 'calcimax', 'cipcal', 'calcium', 'calcium ki goli'], { hi: 'कैल्शियम की गोली' }),
  m('Vitamin D3', 'sachet', [60000], ['calcirol', 'd rise', 'uprise d 3', 'cholecalciferol', 'vitamin d', 'vitamin d 3'], { unit: 'IU', hi: 'विटामिन डी' }),
  m('Vitamin B Complex', 'capsule', [], ['becosules', 'b complex', 'neurobion', 'polybion', 'becozyme', 'vitamin b complex'], { hi: 'विटामिन बी कॉम्प्लेक्स' }),
  m('Methylcobalamin', 'tablet', [500, 1500], ['mecobalamin', 'nurokind', 'vitamin b 12', 'b 12', 'methylcobalamine'], { unit: 'mcg', hi: 'विटामिन बी बारह' }),
  m('Vitamin C', 'tablet', [500], ['limcee', 'celin', 'ascorbic acid'], { hi: 'विटामिन सी' }),
  m('Multivitamin', 'tablet', [], ['zincovit', 'supradyn', 'a to z', 'multi vitamin', 'multivitamins'], { hi: 'मल्टीविटामिन' }),

  // --- Nerves, sleep, mood ---
  m('Alprazolam', 'tablet', [0.25, 0.5], ['alprax', 'restyl', 'alprazolame'], { maxDailyMg: 4 }),
  m('Clonazepam', 'tablet', [0.25, 0.5, 1], ['clonotril', 'lonazep', 'clonazepame'], { maxDailyMg: 4 }),
  m('Amitriptyline', 'tablet', [10, 25], ['tryptomer', 'amitriptylin'], { maxDailyMg: 150 }),
  m('Escitalopram', 'tablet', [5, 10, 20], ['nexito', 'cipralex', 'escitaloprame'], { maxDailyMg: 20 }),
  m('Gabapentin', 'capsule', [100, 300, 400], ['gabapin', 'gabapentine'], { maxDailyMg: 3600 }),
  m('Pregabalin', 'capsule', [75, 150], ['pregalin', 'lyrica', 'pregaba', 'pregabaline'], { maxDailyMg: 600 }),
  m('Betahistine', 'tablet', [8, 16, 24], ['vertin', 'betahistin'], { maxDailyMg: 48 }),

  // --- Skin, urology ---
  m('Clotrimazole Cream', 'cream', [], ['candid', 'canesten', 'clotrimazole', 'clotrimazol']),
  m('Mupirocin Ointment', 'ointment', [], ['t bact', 'bactroban', 'mupirocin']),
  m('Tamsulosin', 'capsule', [0.4], ['urimax', 'veltam', 'tamsulosine']),
];

module.exports = { MEDICINES };
