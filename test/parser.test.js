'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

const { parsePrescription, freqPerDay } = require('../server/parser');
const { buildInstructions } = require('../server/instructions');

const row = (m) => [m.name, m.strength, m.dose, m.frequency, m.timing, m.duration];

test('English dictation with punctuation', () => {
  const { prescription: p, warnings } = parsePrescription(
    'Patient Ramesh Kumar, age 45, fever and body ache. Paracetamol 650 one tablet three times a day after food for 5 days. Cetirizine 10 mg once at night for 3 days. Review after 5 days.',
    'en'
  );
  assert.deepEqual(p.patient, { name: 'Ramesh Kumar', age: 45, gender: '' });
  assert.equal(p.complaints, 'Fever and body ache');
  assert.equal(p.medicines.length, 2);
  assert.deepEqual(row(p.medicines[0]), ['Paracetamol', '650 mg', '1 tablet', 'Three times a day', 'After food', '5 days']);
  assert.deepEqual(row(p.medicines[1]), ['Cetirizine', '10 mg', '1 tablet', 'Once a day', 'At night', '3 days']);
  assert.equal(p.medicines.some((m) => m.unclear), false);
  assert.equal(p.followUp, 'After 5 days');
  assert.match(p.followUpDate, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(warnings.length, 0);
});

test('same dictation without any punctuation (raw speech recognition output)', () => {
  const { prescription: p } = parsePrescription(
    'patient ramesh kumar age 45 fever and body ache paracetamol 650 one tablet three times a day after food for 5 days cetirizine 10 mg once at night for 3 days review after 5 days',
    'en'
  );
  assert.equal(p.patient.name, 'Ramesh Kumar');
  assert.equal(p.patient.age, 45);
  assert.equal(p.complaints, 'Fever and body ache');
  assert.deepEqual(p.medicines.map((m) => m.name), ['Paracetamol', 'Cetirizine']);
  assert.equal(p.followUp, 'After 5 days');
});

test('Hinglish dictation with Hindi numbers and brand names', () => {
  const { prescription: p } = parsePrescription(
    'Patient Sunita Devi, umar 52 saal, mahila, khansi aur bukhar. Dolo 650 ek goli din mein teen baar khane ke baad paanch din. Azithromycin 500 din mein ek baar teen din. Pan 40 subah khali pet saat din. Paani zyada piyen aur aaram karen. Paanch din baad dikhayen.',
    'hi'
  );
  assert.deepEqual(p.patient, { name: 'Sunita Devi', age: 52, gender: 'F' });
  assert.equal(p.complaints, 'Cough and fever');
  assert.deepEqual(row(p.medicines[0]), ['Paracetamol', '650 mg', '1 tablet', 'Three times a day', 'After food', '5 days']);
  assert.deepEqual(row(p.medicines[1]), ['Azithromycin', '500 mg', '1 tablet', 'Once a day', '', '3 days']);
  assert.deepEqual(row(p.medicines[2]), ['Pantoprazole', '40 mg', '1 tablet', 'Once a day', 'Morning, empty stomach', '7 days']);
  assert.equal(p.advice, 'Paani zyada piyen aur aaram karen');
  assert.equal(p.followUp, 'After 5 days');
});

test('abbreviations OD / BD / TDS and "Tab" prefixes', () => {
  const { prescription: p } = parsePrescription(
    'Patient Mohan Lal 60 years male diabetes and hypertension. Tab Metformin 500 BD after food for 30 days. Amlodipine 5 mg OD. Amoxicillin 500 one capsule TDS for 5 days. Follow up in 1 month.',
    'en'
  );
  assert.deepEqual(p.patient, { name: 'Mohan Lal', age: 60, gender: 'M' });
  assert.equal(p.medicines[0].frequency, 'Twice a day');
  assert.equal(p.medicines[0].timing, 'After food');
  assert.equal(p.medicines[1].frequency, 'Once a day');
  assert.equal(p.medicines[2].frequency, 'Three times a day');
  assert.equal(p.medicines[2].dose, '1 capsule');
  assert.equal(p.followUp, 'After 1 month');
});

test('mis-heard medicine name is corrected by fuzzy match and says so', () => {
  const { prescription: p } = parsePrescription(
    'Patient Imran Khan age 30 cold. Cetrizin 10 mg once at night for 3 days. Metformen 500 twice a day.',
    'en'
  );
  assert.equal(p.medicines[0].name, 'Cetirizine');
  assert.equal(p.medicines[0].unclear, false);
  assert.match(p.medicines[0].note, /Heard "cetrizin"/);
  assert.equal(p.medicines[1].name, 'Metformin');
});

test('unknown medicine is flagged unclear, never guessed', () => {
  const { prescription: p, warnings } = parsePrescription(
    'Patient Pooja Verma age 28 female throat pain. Amoxicillin 500 one capsule three times a day for 5 days. Zyloric 100 once a day for 10 days. Warm salt water gargle.',
    'en'
  );
  assert.equal(p.medicines.length, 2);
  assert.equal(p.medicines[1].name, 'Zyloric');
  assert.equal(p.medicines[1].unclear, true);
  assert.equal(p.medicines[1].frequency, 'Once a day');
  assert.equal(p.advice, 'Warm salt water gargle');
  assert.ok(warnings.some((w) => w.level === 'warn' && w.medicineIndex === 1 && /not recognised/.test(w.message)));
});

test('paracetamol above 4 g per day raises a danger warning', () => {
  const { warnings } = parsePrescription(
    'Patient Ravi Das age 35 fever. Paracetamol 1000 mg two tablets three times a day for 3 days.',
    'en'
  );
  const danger = warnings.find((w) => w.level === 'danger');
  assert.ok(danger, 'expected a danger warning');
  assert.equal(danger.medicineIndex, 0);
  assert.match(danger.message, /6 g per day/);
});

test('Hindi (Devanagari) dictation is understood', () => {
  const { prescription: p } = parsePrescription(
    'मरीज सुनीता देवी उम्र 52 साल बुखार। पैरासिटामोल 650 एक गोली दिन में तीन बार खाने के बाद पांच दिन। पांच दिन बाद दिखाएं।',
    'hi'
  );
  assert.equal(p.patient.name, 'सुनीता देवी');
  assert.equal(p.patient.age, 52);
  assert.deepEqual(row(p.medicines[0]), ['Paracetamol', '650 mg', '1 tablet', 'Three times a day', 'After food', '5 days']);
  assert.equal(p.followUp, 'After 5 days');
});

test('patient instructions are simple Hindi and tolerate edited values', () => {
  const out = buildInstructions({
    patient: { name: 'Ramesh Kumar', age: 45, gender: 'M' },
    medicines: [
      { name: 'Paracetamol', strength: '650 mg', dose: '1 tablet', frequency: '3 times a day', timing: 'After food', duration: '5 days', unclear: false, note: '' },
      { name: 'Cetirizine', strength: '10 mg', dose: '1 tablet', frequency: 'OD', timing: 'At night', duration: '3 days', unclear: false, note: '' },
    ],
    advice: '', followUp: 'After 5 days', followUpDate: '',
  }, 'hi');
  assert.equal(out.lang, 'hi');
  assert.ok(out.text.includes('पैरासिटामोल 650, एक गोली, दिन में तीन बार, खाना खाने के बाद, पाँच दिन तक।'));
  assert.ok(out.text.includes('दिन में एक बार'));
  assert.ok(out.text.includes('पाँच दिन बाद दोबारा दिखाने आएँ।'));
  assert.equal(freqPerDay('TDS'), 3);
  const en = buildInstructions({ patient: { name: 'Ramesh Kumar' }, medicines: [{ name: 'Paracetamol', strength: '650 mg', dose: '1 tablet', frequency: 'Three times a day', timing: 'After food', duration: '5 days' }] }, 'en');
  assert.ok(en.text.includes('Paracetamol 650, one tablet, three times a day, after food, for five days.'));
});
