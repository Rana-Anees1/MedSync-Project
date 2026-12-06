import { useState } from 'react';
import { FileText } from 'lucide-react';

const TEMPLATES = [
  { id: 1, name: 'Laparoscopic cholecystectomy', items: 9, duration: 75 },
  { id: 2, name: 'Inguinal hernia repair (open mesh)', items: 7, duration: 60 },
  { id: 3, name: 'Total thyroidectomy', items: 9, duration: 120 },
  { id: 4, name: 'Laparoscopic interval appendicectomy', items: 5, duration: 60 },
  { id: 5, name: 'Excision of pilonidal sinus', items: 5, duration: 45 },
];

export default function TemplatesPage() {
  const [selected, setSelected] = useState(TEMPLATES[0]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold', margin: 0, color: '#0f172a' }}>Procedure Templates</h1>
        <p style={{ color: '#64748b', marginTop: '4px', margin: 0 }}>Clinicians define what "ready" means for each operation.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '24px' }}>
        
        {/* Left Side: Templates List */}
        <div style={{ background: 'white', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', padding: '16px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px', color: '#0f172a' }}>Procedures</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {TEMPLATES.map(t => (
              <button 
                key={t.id}
                onClick={() => setSelected(t)}
                style={{ 
                  display: 'flex', flexDirection: 'column', alignItems: 'flex-start', padding: '12px 16px', 
                  background: selected.id === t.id ? '#eff6ff' : 'transparent',
                  border: '1px solid', borderColor: selected.id === t.id ? '#bfdbfe' : 'transparent',
                  borderRadius: '8px', cursor: 'pointer', textAlign: 'left'
                }}
              >
                <strong style={{ color: selected.id === t.id ? '#0a6cf0' : '#0f172a', fontSize: '14px' }}>{t.name}</strong>
                <span style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>{t.items} items · {t.duration} min</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Side: Template Details */}
        <div style={{ background: 'white', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', padding: '24px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 'bold', margin: 0, color: '#0f172a' }}>{selected.name}</h2>
          <p style={{ color: '#64748b', marginTop: '4px', marginBottom: '24px' }}>Typical duration: {selected.duration} minutes</p>
          
          <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
            <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', flex: 1, border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '24px', fontWeight: 'bold', color: '#0a6cf0' }}>{selected.items}</span>
              <p style={{ margin: 0, fontSize: '13px', color: '#64748b', fontWeight: '600' }}>Readiness Items</p>
            </div>
            <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', flex: 1, border: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '24px', fontWeight: 'bold', color: '#16a34a' }}>Yes</span>
              <p style={{ margin: 0, fontSize: '13px', color: '#64748b', fontWeight: '600' }}>Active</p>
            </div>
          </div>

          <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px', color: '#0f172a' }}>Readiness Plan</h3>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <li style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: '#f8fafc', borderRadius: '8px' }}>
              <FileText size={18} color="#0a6cf0" /> <span>Complete blood count (CBC)</span>
            </li>
            <li style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: '#f8fafc', borderRadius: '8px' }}>
              <FileText size={18} color="#0a6cf0" /> <span>Liver function tests (LFT)</span>
            </li>
            <li style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: '#f8fafc', borderRadius: '8px' }}>
              <FileText size={18} color="#0a6cf0" /> <span>Pre-anaesthesia assessment</span>
            </li>
            <li style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: '#f8fafc', borderRadius: '8px', color: '#64748b', fontStyle: 'italic' }}>
              ...and {selected.items - 3} more items
            </li>
          </ul>
        </div>

      </div>
    </div>
  );
}