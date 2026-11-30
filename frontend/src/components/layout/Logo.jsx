export default function Logo() {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#0a6cf0', fontWeight: 'bold', fontSize: '20px' }}>
      <svg viewBox="0 0 32 32" width="28" height="28" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="32" height="32" rx="8" fill="#0a6cf0" />
        <path d="M6 18h6l3-7 4 12 3-5h4" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      MedSync
    </span>
  );
}