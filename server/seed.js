'use strict';
/**
 * Demo data. Runs once, only when the database is empty, so the History page
 * and "last prescription" lookups have something to show on first start.
 */
const { addDays, todayIST } = require('./parser');

function daysAgo(days, hour, minute) {
  const d = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  d.setUTCHours(hour - 5, minute - 30, 0, 0); // IST clinic hours
  return d.toISOString();
}

function demoPrescriptions() {
  const today = todayIST();
  return [
    {
      createdAt: daysAgo(9, 11, 20),
      prescription: {
        lang: 'en',
        transcript: 'Patient Ramesh Kumar, age 45, male, fever and body ache for two days. Paracetamol 500 one tablet three times a day after food for 3 days. ORS one sachet twice a day for 2 days. Drink plenty of fluids. Review after 3 days.',
        patient: { name: 'Ramesh Kumar', age: 45, gender: 'M' },
        complaints: 'Fever and body ache for 2 days',
        diagnosis: 'Viral fever',
        medicines: [
          { name: 'Paracetamol', strength: '500 mg', dose: '1 tablet', frequency: 'Three times a day', timing: 'After food', duration: '3 days', unclear: false, note: '' },
          { name: 'ORS', strength: '', dose: '1 sachet', frequency: 'Twice a day', timing: '', duration: '2 days', unclear: false, note: 'Mix in 1 litre of clean water' },
        ],
        advice: 'Drink plenty of fluids. Take rest',
        followUp: 'After 3 days',
        followUpDate: addDays(today, -6),
      },
    },
    {
      createdAt: daysAgo(4, 10, 5),
      prescription: {
        lang: 'hi',
        transcript: 'Patient Sunita Devi, umar 52 saal, mahila, sugar aur BP ki follow up. Metformin 500 ek goli din mein do baar khane ke baad 30 din. Amlodipine 5 mg subah ek goli 30 din. Namak aur cheeni kam len, roz 30 minute paidal chalen. Ek mahine baad dikhayen.',
        patient: { name: 'Sunita Devi', age: 52, gender: 'F' },
        complaints: 'Follow-up for diabetes and high blood pressure',
        diagnosis: 'Type 2 diabetes mellitus, hypertension',
        medicines: [
          { name: 'Metformin', strength: '500 mg', dose: '1 tablet', frequency: 'Twice a day', timing: 'After food', duration: '30 days', unclear: false, note: '' },
          { name: 'Amlodipine', strength: '5 mg', dose: '1 tablet', frequency: 'Once a day', timing: 'Morning', duration: '30 days', unclear: false, note: '' },
        ],
        advice: 'Less salt and sugar. Walk for 30 minutes every day. Fasting blood sugar test before next visit',
        followUp: 'After 1 month',
        followUpDate: addDays(today, 26),
      },
    },
    {
      createdAt: daysAgo(1, 17, 40),
      prescription: {
        lang: 'en',
        transcript: 'Patient Aarav Singh, age 6, male, cough and cold for three days. Syrup Ambroxol 5 ml three times a day for 5 days. Cetirizine 5 mg at night for 3 days. Steam inhalation twice a day. Review after 5 days.',
        patient: { name: 'Aarav Singh', age: 6, gender: 'M' },
        complaints: 'Cough and cold for 3 days',
        diagnosis: 'Upper respiratory tract infection',
        medicines: [
          { name: 'Ambroxol', strength: '', dose: '5 ml', frequency: 'Three times a day', timing: 'After food', duration: '5 days', unclear: false, note: 'Syrup' },
          { name: 'Cetirizine', strength: '5 mg', dose: '1 tablet', frequency: 'Once a day', timing: 'At night', duration: '3 days', unclear: false, note: '' },
        ],
        advice: 'Steam inhalation twice a day. Warm fluids. Avoid cold drinks',
        followUp: 'After 5 days',
        followUpDate: addDays(today, 4),
      },
    },
  ];
}

/** Insert demo prescriptions when the store is empty. Returns how many were added. */
function seedIfEmpty(db) {
  if (db.count() > 0) return 0;
  const settings = db.getSettings();
  const demos = demoPrescriptions();
  for (const demo of demos) {
    db.savePrescription(
      Object.assign({}, demo.prescription, { doctor: settings.doctorName, clinic: settings.clinicName }),
      { createdAt: demo.createdAt }
    );
  }
  return demos.length;
}

module.exports = { seedIfEmpty, demoPrescriptions };
