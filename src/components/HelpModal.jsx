import { X, BookOpen, Wrench, Copy, EyeOff, HelpCircle } from 'lucide-react';

export default function HelpModal({ showSalesLayer, onClose }) {
  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(5, 10, 20, 0.78)',
        backdropFilter: 'blur(6px)',
        zIndex: 80,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        overflowY: 'auto',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        style={{
          width: 'min(680px, 100%)',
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
            background: 'linear-gradient(135deg, #13254b, #0f1b33)',
            borderBottom: '1px solid #24344f',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <HelpCircle size={19} color="#38bdf8" />
            <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: '#f8fafc' }}>
              Waterlase Clinical Hub 1분 사용법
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
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            <X size={15} /> 닫기
          </button>
        </div>

        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', gap: '12px', backgroundColor: '#0e1729', border: '1px solid #24344f', borderRadius: '12px', padding: '14px' }}>
            <div style={{ width: '34px', height: '34px', borderRadius: '9px', backgroundColor: 'rgba(56,189,248,0.16)', color: '#38bdf8', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontWeight: 800 }}>
              1
            </div>
            <div>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#f8fafc', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <BookOpen size={15} color="#38bdf8" /> 5대 카테고리 · 12개 대표 라인업 탐색
              </div>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.6 }}>
                상단 5대 임상 카테고리를 누르면 대표 술식 카드가 정리됩니다. 각 카드 안의 세부 프로토콜 버튼이나 검색창(예: <code style={{ color: '#38bdf8' }}>Troughing</code>, <code style={{ color: '#38bdf8' }}>MZ6</code>)으로 원하는 술식을 바로 찾을 수 있습니다.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', backgroundColor: '#0e1729', border: '1px solid #24344f', borderRadius: '12px', padding: '14px' }}>
            <div style={{ width: '34px', height: '34px', borderRadius: '9px', backgroundColor: 'rgba(56,189,248,0.16)', color: '#38bdf8', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontWeight: 800 }}>
              2
            </div>
            <div>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#f8fafc', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Copy size={15} color="#38bdf8" /> 임상 영상 · 단계별 세팅 원클릭 복사
              </div>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.6 }}>
                카드를 클릭하면 한국어 임상 영상(등록 술식), 적응증, 단계별 세팅 표, 임상 포인트가 한 화면에 열립니다. <strong>[세팅 복사]</strong>로 파라미터를 즉시 복사할 수 있으며, 상단 <strong>연관 세부 프로토콜</strong> 탭으로 같은 분야의 세부 술식을 바로 전환할 수 있습니다.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', backgroundColor: '#0e1729', border: '1px solid #24344f', borderRadius: '12px', padding: '14px' }}>
            <div style={{ width: '34px', height: '34px', borderRadius: '9px', backgroundColor: 'rgba(45,212,191,0.16)', color: '#2dd4bf', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontWeight: 800 }}>
              3
            </div>
            <div>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#f8fafc', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Wrench size={15} color="#2dd4bf" /> 민트색 팁 배지(↗) 양방향 연계
              </div>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.6 }}>
                어디서든 <span style={{ color: '#2dd4bf', fontWeight: 700 }}>MZ6 ↗</span>, <span style={{ color: '#2dd4bf', fontWeight: 700 }}>RFPT5 ↗</span> 같은 민트색 팁 배지를 누르면 해당 팁의 제품 사진·직경·길이·적응증 팝업이 열립니다. 반대로 <strong>[팁 가이드]</strong> 탭에서 팁을 선택하면 그 팁을 쓰는 술식 목록으로 바로 이동할 수 있습니다.
              </p>
            </div>
          </div>

          {import.meta.env.VITE_HUB_MODE !== 'offline-client' && showSalesLayer && (
            <div style={{ display: 'flex', gap: '12px', backgroundColor: 'rgba(229,184,92,0.1)', border: '1px solid rgba(229,184,92,0.35)', borderRadius: '12px', padding: '14px' }}>
              <div style={{ width: '34px', height: '34px', borderRadius: '9px', backgroundColor: 'rgba(229,184,92,0.2)', color: '#e5b85c', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <EyeOff size={17} />
              </div>
              <div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#e5b85c', marginBottom: '4px' }}>
                  사내 영업팀 활용 팁 (영업 모드 전용)
                </div>
                <p style={{ margin: 0, fontSize: '0.81rem', color: '#f3e5c0', lineHeight: 1.65 }}>
                  • 상담 전 술식 모달에서 <strong>원장님 상담 멘트</strong>와 <strong>근거·금지 표현</strong>을 확인하세요.<br />
                  • 원장님과 화면을 같이 볼 때는 상단 <strong>[원장님 화면 전환]</strong>을 누르면 모든 사내 정보·편집 버튼이 즉시 숨겨집니다. *(복귀는 우상단 자물쇠 버튼 클릭)*
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
