import type { Prescription, Settings } from '@/lib/api';
import { scheduleFrom } from '@/components/Medical';
import { formatDate } from '@/lib/utils';

// Letterhead prescription. Hidden on screen (unless `preview`), shown alone when printing.
export function PrintSheet({ rx, settings, preview }: { rx: Prescription | null; settings: Settings | null; preview?: boolean }) {
  if (!rx) return null;
  const s = settings;
  const date = formatDate(rx.createdAt || new Date().toISOString());
  const cell: React.CSSProperties = { border: '1px solid #cfcfcf', padding: '7px 9px', textAlign: 'left', verticalAlign: 'top' };
  const head: React.CSSProperties = { ...cell, background: '#f3f1ec', fontSize: '9.5pt', textTransform: 'uppercase', letterSpacing: '0.05em' };

  return (
    <div
      className={preview ? '' : 'print-sheet'}
      style={{ fontFamily: "Inter, 'Noto Sans Devanagari', sans-serif", color: '#111', background: '#fff', padding: preview ? 28 : 0 }}
    >
      <header style={{ display: 'flex', justifyContent: 'space-between', gap: 24, borderBottom: '2.5px solid #0f766e', paddingBottom: 12 }}>
        <div>
          <div style={{ fontSize: '19pt', fontWeight: 700, letterSpacing: '-0.01em', color: '#0f766e' }}>{s?.clinicName || 'Clinic'}</div>
          <div style={{ fontSize: '9.5pt', color: '#444', marginTop: 3 }}>{s?.clinicAddress}</div>
          <div style={{ fontSize: '9.5pt', color: '#444' }}>{s?.clinicPhone}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '12.5pt', fontWeight: 600 }}>{s?.doctorName}</div>
          <div style={{ fontSize: '9.5pt', color: '#444', marginTop: 3 }}>{s?.qualification}</div>
          <div style={{ fontSize: '9.5pt', color: '#444' }}>Reg. No. {s?.regNo}</div>
        </div>
      </header>

      <section style={{ display: 'flex', justifyContent: 'space-between', gap: 16, padding: '12px 0', borderBottom: '1px solid #d8d8d8', fontSize: '10.5pt' }}>
        <div>
          <strong>{rx.patient.name || 'Patient'}</strong>
          {rx.patient.age ? `, ${rx.patient.age} yrs` : ''}
          {rx.patient.gender ? `, ${rx.patient.gender === 'M' ? 'Male' : 'Female'}` : ''}
        </div>
        <div>
          Date: <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{date}</span>
          {rx.id ? <span style={{ marginLeft: 14 }}>Rx No. {rx.id}</span> : null}
        </div>
      </section>

      {(rx.complaints || rx.diagnosis) && (
        <section style={{ padding: '10px 0', fontSize: '10.5pt', lineHeight: 1.6 }}>
          {rx.complaints && (
            <div>
              <strong>Complaints:</strong> {rx.complaints}
            </div>
          )}
          {rx.diagnosis && (
            <div>
              <strong>Diagnosis:</strong> {rx.diagnosis}
            </div>
          )}
        </section>
      )}

      <div style={{ fontFamily: 'Georgia, serif', fontSize: '24pt', fontWeight: 700, color: '#0f766e', margin: '6px 0 8px' }}>Rx</div>

      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5pt' }}>
        <thead>
          <tr>
            <th style={{ ...head, width: 28 }}>#</th>
            <th style={head}>Medicine</th>
            <th style={head}>Dose</th>
            <th style={head}>Frequency</th>
            <th style={head}>Timing</th>
            <th style={head}>Duration</th>
            <th style={{ ...head, textAlign: 'center' }}>Morning / Noon / Night</th>
          </tr>
        </thead>
        <tbody>
          {rx.medicines.map((m, i) => (
            <tr key={i}>
              <td style={cell}>{i + 1}</td>
              <td style={cell}>
                <strong>{m.name}</strong> {m.strength}
              </td>
              <td style={cell}>{m.dose}</td>
              <td style={cell}>{m.frequency}</td>
              <td style={cell}>{m.timing}</td>
              <td style={cell}>{m.duration}</td>
              <td style={{ ...cell, textAlign: 'center', whiteSpace: 'nowrap' }}>
                {scheduleFrom(m.frequency, m.timing).asNeeded
                  ? 'When needed'
                  : scheduleFrom(m.frequency, m.timing).slots.map((on, k) => (
                      <span
                        key={k}
                        style={{
                          display: 'inline-block',
                          width: 13,
                          height: 13,
                          margin: '0 5px',
                          borderRadius: '50%',
                          border: '1.5px solid #0f766e',
                          background: on ? '#0f766e' : 'transparent',
                          verticalAlign: 'middle',
                        }}
                      />
                    ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {rx.advice && (
        <section style={{ marginTop: 14, fontSize: '10.5pt', lineHeight: 1.6 }}>
          <strong>Advice:</strong> {rx.advice}
        </section>
      )}
      {(rx.followUp || rx.followUpDate) && (
        <section style={{ marginTop: 6, fontSize: '10.5pt' }}>
          <strong>Follow-up:</strong> {rx.followUp}
          {rx.followUpDate ? ` (${formatDate(rx.followUpDate)})` : ''}
        </section>
      )}

      <footer style={{ marginTop: 64, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: '9pt', color: '#555' }}>
        <div>Dictated with RxVoice and confirmed by the doctor.</div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ borderTop: '1px solid #333', width: 190, marginBottom: 4 }} />
          <div style={{ color: '#111', fontSize: '10pt' }}>{s?.doctorName}</div>
          <div>Signature</div>
        </div>
      </footer>
    </div>
  );
}
