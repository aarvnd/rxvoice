// Typed client for the RxVoice Express API.

export type Gender = 'M' | 'F' | '';

export interface Medicine {
  name: string;
  strength: string;
  dose: string;
  frequency: string;
  timing: string;
  duration: string;
  unclear: boolean;
  note: string;
}

export interface Prescription {
  id?: number | string;
  createdAt?: string;
  confirmed?: boolean;
  lang: string;
  transcript: string;
  doctor?: string;
  clinic?: string;
  patient: { name: string; age: number | null; gender: Gender };
  complaints: string;
  diagnosis: string;
  medicines: Medicine[];
  advice: string;
  followUp: string;
  followUpDate: string;
}

export interface Warning {
  level: 'warn' | 'danger';
  message: string;
  medicineIndex: number | null;
}

export interface ParseResult {
  prescription: Prescription;
  warnings: Warning[];
  engine: 'rules' | 'ai';
  aiKeySet: boolean;
}

export interface Health {
  ok: boolean;
  db: string;
  aiKeySet: boolean;
  engine: 'rules' | 'ai';
}

export interface PatientSummary {
  name: string;
  age: number | null;
  gender: Gender;
  visits: number;
  lastVisit: string;
}

export interface Stats {
  today: number;
  totalPatients: number;
  totalPrescriptions: number;
  avgMinutesSaved: number;
}

export interface Settings {
  doctorName: string;
  qualification: string;
  regNo: string;
  clinicName: string;
  clinicAddress: string;
  clinicPhone: string;
}

export interface Instructions {
  text: string;
  lines: string[];
  lang: string;
}

export const emptyMedicine = (): Medicine => ({
  name: '',
  strength: '',
  dose: '',
  frequency: '',
  timing: '',
  duration: '',
  unclear: false,
  note: '',
});

export const emptyPrescription = (lang = 'en'): Prescription => ({
  lang,
  transcript: '',
  patient: { name: '', age: null, gender: '' },
  complaints: '',
  diagnosis: '',
  medicines: [],
  advice: '',
  followUp: '',
  followUpDate: '',
});

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    });
  } catch {
    throw new Error('Cannot reach the RxVoice server. Check that it is running.');
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { error?: string }).error || `Request failed (${res.status})`);
  return body as T;
}

export const api = {
  health: () => request<Health>('/api/health'),
  parse: (text: string, lang: string) =>
    request<ParseResult>('/api/parse', { method: 'POST', body: JSON.stringify({ text, lang }) }),
  save: (rx: Prescription) =>
    request<Prescription>('/api/prescriptions', { method: 'POST', body: JSON.stringify({ ...rx, confirmed: true }) }),
  list: (patient = '', limit = 100) =>
    request<{ items: Prescription[] }>(`/api/prescriptions?patient=${encodeURIComponent(patient)}&limit=${limit}`),
  last: (patient: string) => request<Prescription>(`/api/prescriptions/last?patient=${encodeURIComponent(patient)}`),
  get: (id: number | string) => request<Prescription>(`/api/prescriptions/${id}`),
  instructions: (rx: Prescription, lang: string) =>
    request<Instructions>('/api/patient-instructions', { method: 'POST', body: JSON.stringify({ prescription: rx, lang }) }),
  patients: () => request<{ items: PatientSummary[] }>('/api/patients'),
  stats: () => request<Stats>('/api/stats'),
  settings: () => request<Settings>('/api/settings'),
  saveSettings: (s: Settings) => request<Settings>('/api/settings', { method: 'PUT', body: JSON.stringify(s) }),
};

export const SAMPLE_EN =
  'Patient Ramesh Kumar, age 45, fever and body ache. Paracetamol 650 one tablet three times a day after food for 5 days. Cetirizine 10 mg once at night for 3 days. Review after 5 days.';

export const SAMPLE_HI =
  'Patient Sunita Devi, umar 52 saal, mahila, khansi aur bukhar. Dolo 650 ek goli din mein teen baar khane ke baad paanch din. Azithromycin 500 din mein ek baar teen din. Pan 40 subah khali pet saat din. Paani zyada piyen aur aaram karen. Paanch din baad dikhayen.';

/** Plain-text version of a prescription, used by Share. */
export function prescriptionToText(rx: Prescription, s?: Settings | null) {
  const lines: string[] = [];
  if (s) lines.push(`${s.clinicName} | ${s.doctorName}`);
  const p = rx.patient;
  lines.push(`Patient: ${p.name || '-'}${p.age ? `, ${p.age} yrs` : ''}${p.gender ? `, ${p.gender}` : ''}`);
  if (rx.complaints) lines.push(`Complaints: ${rx.complaints}`);
  if (rx.diagnosis) lines.push(`Diagnosis: ${rx.diagnosis}`);
  lines.push('', 'Rx');
  rx.medicines.forEach((m, i) => {
    const parts = [m.name, m.strength, m.dose, m.frequency, m.timing, m.duration].filter(Boolean);
    lines.push(`${i + 1}. ${parts.join(' - ')}`);
  });
  if (rx.advice) lines.push('', `Advice: ${rx.advice}`);
  if (rx.followUp) lines.push(`Follow-up: ${rx.followUp}`);
  return lines.join('\n');
}
