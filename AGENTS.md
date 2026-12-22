# Waterlase Clinical Hub 작업지침 (운영 · 유지보수 · 인수인계)

최종 갱신: 2026-12-22 · 기준 브랜치: `feat/clinical-sales-tips-hub` (로컬: `E:\요청\BIOLASE\@BIOLASE 배포\waterlase-protocols`)

---

## 1. 핵심 아키텍처 및 배포 원칙

- **단일 프로젝트 · 3단 URL 분리** (`mosamlee/waterlase-protocols` → Vercel `flybj` 팀)
  1. **`/` (원장님 공개 메인)**: 로그인·자물쇠·관리 버튼 일절 금지. 순수 임상 프로토콜 / 사용 가이드·인터뷰 / 팁 가이드 / `NAS 자료실 ↗` / `사용법`만 노출.
  2. **`/sales` (국내영업 전용)**: 영문 아이디 + 비밀번호 로그인 (**초기 비밀번호 = 본인 영문 아이디**, 로그인 후 본인 변경 가능). **읽기·복사 전용**으로 원장님 상담 멘트·근거/금지 표현·검수 메모 18건·D등급 술식·팁 USD 참고가 제공. 모든 열람·복사·팁 조회를 `/api/track`으로 자동 기록. *(편집·숨김 버튼 금지)*
  3. **`/admin` (관리자 콘솔)**: 관리자 비밀번호(`ADMIN_PASSWORD`, 기본 `qwer123!@`) 인증. ① 사원별 사용 현황 대시보드 + CSV 다운로드, ② 국내영업 영문 아이디 엑셀 일괄 등록 및 `비번=아이디` 1클릭 초기화, ③ 술식·가이드 노출 ON/OFF 및 YouTube ID 연결 전담.
- **검색엔진 차단 유지**: `public/robots.txt`에서 `/sales`, `/admin`, `/api/` 크롤링 차단 유지.
- **운영 배포 보호**: 테스트 검증 및 사용자 승인 전 `main` 머지 및 `https://waterlase-protocols.vercel.app/` 덮어쓰기 금지.

---

## 2. 콘텐츠 · 데이터 · 출처 기준

- **5대 카테고리 × 12개 대표 라인업 고정** (레퍼런스 이미지 기준)
  1. `1. Hygiene Care – Inflammation Control`: `Scaling`, `Initial Periodontal & Peri-implant Treatment`
  2. `2. Soft Tissue Cutting`: `Gingivectomy`, `Frenectomy`, `Fibroma Removal`
  3. `3. Soft & Hard Tissue – Definitive Treatment`: `Crown Lengthening`, `Advanced Periodontitis & Peri-implantitis Treatment`
  4. `4. Esthetics`: `Esthetic Soft Tissue Management`, `Crown / Veneer Removal`, `Class V Restoration`
  5. `5. Endodontics`: `Root Canal Disinfection`, `Apicoectomy`
  - 세부 프로토콜(31개 공개 + 2개 사내 전용 `Pulp Cap`)은 각 대표 라인업 카드 안에 연관 프로토콜로 연결.
- **영상 정책**:
  - `Waterlase iPlus 영업임상활용.html`에 내장된 미정리 MP4 29편은 **사용 금지**.
  - 공식 제작·선별된 한국어 YouTube 영상(`@megagenglobal` 등)만 연결. *(현재 공식 임상 영상 8편 + 장비 사용 가이드 4편 + 유저 인터뷰 4편)*
- **수치 및 표기 기준**:
  - 실제 iPlus 장비 화면 촬영값(`Waterlase_iPlus_설정표_정리.md`, 근거: 사진)과 공식 사용설명서·REPAIR 가이드를 기준으로 기재.
  - 원장님 화면에 `"확인 필요"` 같은 내부 작업 메모 노출 금지 (전용 프리셋 미지정 항목은 `"전용 프리셋 미지정 · iPlus 본체 기준 적용"`으로 정제).
  - 상담 멘트에는 과장/보장 표현(`무통`, `100% 제거`, `재생 보장`, `초음파 완전 대체`) 금지.
- **팁 가이드 연계 (`biolase_tips_한글.html`)**:
  - 기본 필터는 `Waterlase iPlus · Express · MD` (46개), 전체 72개 전환 지원.
  - 모든 팁 배지(`MZ6 ↗`, `RFPT5 ↗`)는 양방향 모달 연계. 미국 스토어 USD 참고가는 `/sales`와 사내 오프라인 HTML에서만 노출.
- **NAS 자료실 링크**: `https://webhard.imegagen.com:5001/sharing/e99B9RnxF` (`NAS 자료실 ↗`, 새 창 열기).

---

## 3. 보안 및 오프라인 빌드 기준

- **웹 보안 서버 분리**:
  - 공개 번들(`dist/assets/*.js`)과 원장님 오프라인 HTML(`waterlase-hub-client-offline.html`)에는 **비밀번호, 상담 멘트, USD 가격, 검수 메모, `Pulp Cap`(D등급)이 0건**이어야 함.
  - 사내 전용 데이터는 `server-data/salesOverlay.json`에만 보관하고, `/api/sales-auth`·`/api/sales-data` 서버 인증 통과 후에만 내려줌.
- **오프라인 HTML 2종 자동 생성 (`npm run build:offline`)**:
  - Waterlase 팁 이미지 46장 Base64 내장(`server-data/tipImageCache.json`) + 누락 시 SVG 폴백 유지.
  - 빌드 후 자동 보안 검사(`scripts/build-offline.mjs`) 통과 필수.
  - 배포 파일명 구분: `01_원장님_배포용_오프라인.html` (외부 배포 가능) / `02_사내영업용_오프라인.html` (사내 전용, 외부 유출 금지).

---

## 4. UI · 모바일 UX 필수 기준

- **모바일(`390px`) 기준**:
  - 헤더는 비고정(`position: relative`) 슬림 형태, 5대 카테고리는 가로 스와이프 1줄(`34px`) 유지 → 첫 카드가 첫 화면(844px) 안에 노출되어야 함.
  - 4단계 이상 프로토콜 표는 `640px` 이하에서 **스택형 카드 리스트**로 자동 전환 (가로 넘침·1글자 줄바꿈 금지).
  - `팁 가이드`는 모바일 2열 그리드 유지.
- **처음 사용자 온보딩**: 첫 방문 1줄 안내 바 + 상단 `? 사용법` 1분 가이드 모달 유지.

---

## 5. 표준 업데이트 및 검증 루틴

작업 위치: `E:\요청\BIOLASE\@BIOLASE 배포\waterlase-protocols`

1. **유튜브 신규 영상 수집 (A안 · 선별 승인)**:
   ```powershell
   npm run sync:youtube
   ```
   `server-data/youtubeCandidates.json` 확인 → 승인된 임상 영상 ID는 `scripts/extract-data.mjs`에, 사용 가이드/인터뷰는 `src/data/guides.json`에 반영.
2. **데이터 재생성 & 팁 이미지 캐시**:
   ```powershell
   npm run extract
   npm run cache:tips
   ```
3. **린트 · 웹 빌드 · 오프라인 빌드 & 보안 검사**:
   ```powershell
   npm run lint
   npm run build
   npm run build:offline
   ```
4. **배포 패키지 갱신**:
   `dist-offline/waterlase-hub-client-offline.html` 및 `waterlase-hub-sales-offline.html`을 `E:\요청\BIOLASE\@BIOLASE 배포\Waterlase_Hub_배포패키지\`로 복사.
5. **Supabase 운영 연동 (Vercel 최초 1회)**:
   - `supabase/schema.sql`을 Supabase SQL Editor에서 실행.
   - Vercel 환경변수에 `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSWORD` 등록.
