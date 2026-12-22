import { X, ShieldAlert } from 'lucide-react';

export default function MemoModal({ memos, onClose }) {
  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(5, 10, 20, 0.78)',
        backdropFilter: 'blur(6px)',
        zIndex: 70,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px 16px',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        style={{
          width: 'min(880px, 100%)',
          maxHeight: '88vh',
          overflowY: 'auto',
          backgroundColor: '#111c30',
          border: '1px solid #2a3d5c',
          borderRadius: '18px',
          boxShadow: '0 30px 90px -20px rgba(0, 0, 0, 0.75)',
        }}
      >
        <div
          style={{
            position: 'sticky',
            top: 0,
            background: '#13254b',
            borderBottom: '1px solid #24344f',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldAlert size={18} color="#e5b85c" />
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#f8fafc' }}>
              사용 전 확인 및 자료 간 수치 차이 검수 메모 ({memos.length}건 · 사내 영업 전용)
            </h3>
          </div>
          <button
            onClick={onClose}
            style={{
              backgroundColor: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              color: '#f8fafc',
              borderRadius: '8px',
              height: '32px',
              padding: '0 10px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              cursor: 'pointer',
              fontSize: '0.82rem',
            }}
          >
            <X size={15} /> 닫기
          </button>
        </div>

        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              backgroundColor: 'rgba(229,184,92,0.1)',
              border: '1px solid rgba(229,184,92,0.3)',
              borderRadius: '12px',
              padding: '14px 16px',
              fontSize: '0.84rem',
              lineHeight: 1.65,
              color: '#f3e5c0',
            }}
          >
            <strong style={{ color: '#e5b85c', display: 'block', marginBottom: '6px' }}>공통 사용 전 확인 원칙</strong>
            <ul style={{ paddingLeft: '18px', margin: 0 }}>
              <li>설정값은 해당 술식의 가장 낮은 권장 출력에서 시작해 조직 반응을 보며 조정합니다. (BIOLASE WaterLase iPlus User Manual)</li>
              <li>레이저로 제거한 종물·병소 조직은 모두 조직병리 검사를 의뢰합니다.</li>
              <li>수치는 제조사 공개 자료 정리본이며 장비 화면 프리셋과 다를 수 있으므로 장비 화면 값을 최종 기준으로 확인합니다.</li>
              <li>“FDA cleared” 등 미국 허가 문구는 국내 허가 범위와 다를 수 있어 사내 인허가 확인 후 사용합니다.</li>
            </ul>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {memos.map((m, idx) => (
              <div
                key={idx}
                style={{
                  backgroundColor: '#0e1729',
                  border: '1px solid #24344f',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  fontSize: '0.84rem',
                  lineHeight: 1.6,
                }}
              >
                <div style={{ fontWeight: 700, color: '#38bdf8', marginBottom: '3px' }}>
                  {idx + 1}. {m.title}
                </div>
                <div style={{ color: '#cbd5e1' }}>{m.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
