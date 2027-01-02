# mymemo docs

> `docs/`는 **My Memo** 웹앱 본체입니다. 백엔드 없이 브라우저 자바스크립트가 GitHub API로 저장소의 `data/`를 읽고 커밋하는 포스트잇 메모 홈페이지이며, `deploy.yml`이 이 폴더를 GitHub Pages(Actions)로 배포합니다. 이 문서는 폴더 안 파일들이 어떻게 이어지는지 한 장으로 보여 주는 안내판입니다.

> [!NOTE]
> 이 README는 앱 코드가 아닙니다. 메모 데이터는 `docs/`가 아니라 저장소 루트의 `data/`에 있고, 자세한 사용법은 루트 [README](../README.md)에 있습니다.

---

## 한눈에 보기

| 항목 | 값 | 근거 |
|---|---|---|
| 페이지 | **1개** — `index.html` (잠금화면 + 카드 목록 + 작성/관리자 모달) | `docs/index.html` |
| 스크립트 | **5개** — `config.js`, `js/auth.js`, `assets/site.js`, `js/i18n.js`, `js/app.js` | `docs/` |
| 데이터 위치 | 저장소 `data/` — `index.json`(슬림 목록) · `memo-<id>.json`(1건=1파일) · `attachments/` | 루트 README "구조" |
| 배포 | `deploy.yml` — `main` push·수동 실행 → `docs/`를 Pages 아티팩트로 업로드, 배포 최대 3회 시도 | `.github/workflows/deploy.yml` |
| 읽기 | 누구나 — Contents API, 실패 시 `raw.githubusercontent.com` 폴백 | 루트 README "동작 방식" |
| 쓰기 | 관리자 — Git Data API(blob → tree → commit → ref), 브라우저에 입력한 PAT | 루트 README "토큰(PAT)으로 저장 활성화" |
| 접근 제한 | 접속 코드 게이트 (해시만 저장) + 익명 열람/쓰기 플래그 | `config/access.json`, `js/auth.js` |

> [!IMPORTANT]
> 토큰은 배포물에 넣지 않습니다. `deploy.yml`은 `config.js`에 owner/repo/branch만 주입하고 `token`은 항상 빈 값으로 둡니다. 쓰기 토큰은 관리자 브라우저의 localStorage에만 저장됩니다.

---

## 페이지 맵

| 화면 (같은 `index.html` 안) | `<title>` / 머리 | 보여 주는 것 |
|---|---|---|
| 🔒 잠금화면 | My Memo (`lock-brand`) | 접속 코드 입력. 익명 접근이 켜져 있으면 건너뜀 |
| 🗒️ 메모 목록 | My Memo (`brand-heading`) | 포스트잇 카드(7색), 검색창, 태그 칩(AND 필터), 30개씩 진행형 렌더 |
| ✍️ 작성/수정 모달 | "새 메모 작성" | 제목·내용·태그·색상·첨부 입력 → 저장(Git 커밋) |
| ⚙ 관리자 설정 모달 | "⚙ 관리자 설정" | GitHub 토큰 입력, 👀 익명 접근, ✏️ 익명 쓰기 토글 |

---

## 데이터 흐름

```mermaid
flowchart LR
    subgraph GA["⏰ GitHub Actions"]
        DEP["deploy.yml<br/>push to main · 수동"]
    end
    CFG["docs/config.js<br/>owner · repo · branch<br/>token 비움"]
    subgraph WEB["🌐 docs/ (GitHub Pages)"]
        AUTH["js/auth.js<br/>ALLOW_ANON · ALLOW_ANON_WRITE"]
        SITE["assets/site.js<br/>접속 게이트"]
        I18N["js/i18n.js<br/>한국어/영어"]
        APP["js/app.js<br/>목록·작성·검색·커밋"]
    end
    ACC[("config/access.json<br/>해시만 저장")]
    subgraph REPO["🐙 저장소 data/"]
        IDX[("index.json<br/>슬림 목록")]
        MEMO[("memo-id.json<br/>본문")]
        ATT[("attachments/")]
    end
    RAW["raw.githubusercontent.com<br/>읽기 폴백"]

    DEP -- "런타임 설정 주입" --> CFG
    DEP -- "upload-pages-artifact" --> WEB
    CFG --> APP
    ACC --> SITE
    AUTH --> SITE
    SITE --> APP
    I18N --> APP
    APP -- "읽기 Contents API" --> IDX
    APP -- "더 읽기 · 수정 시 지연 로딩" --> MEMO
    APP -. "403 · 401 시" .-> RAW
    APP -- "쓰기 Git Data API 한 번의 커밋" --> REPO
```

> [!TIP]
> 메모를 저장하면 `memo-<id>.json` + 첨부파일 + `index.json`이 **하나의 커밋**으로 반영됩니다. 그 커밋이 `main` push가 되어 `deploy.yml`이 다시 배포합니다.

### `data/index.json` 항목 필드 (산출, 2027-01-02 기준)

`index.json`의 `memos[]` 항목에 나타나는 키만 적었습니다(내용은 옮기지 않음).

| 필드 | 뜻 (루트 README 기준) |
|---|---|
| `id` · `createdAt` | 메모 식별자·작성 시각 |
| `title` · `snippet` · `more` | 제목, 약 180자 요약, 전체 본문이 더 있는지 |
| `tags` · `color` | 태그, 카드 색상 |
| `attachments` | 첨부파일 목록 |

---

## 기능 카드

| | 기능 | 설명 | 근거 |
|---|---|---|---|
| 🗒️ | 포스트잇 카드 | 7색 파스텔, 직접 선택 또는 id 해시로 자동 배정 | 루트 README "화면 · UX" |
| 🔎 | 검색 + 태그 필터 | 제목·요약·태그 검색, 태그 여러 개는 AND | 루트 README "화면 · UX" |
| ⚡ | 대용량 대비 | 진행형 렌더(30개씩)·슬림 인덱스·본문 지연 로딩 | 루트 README "동작 방식" |
| ✍️ | 작성·수정·복사·삭제 | 각 동작이 Git 커밋 (`memo: edit ...` 등) | 루트 README "사용법" |
| 📎 | 파일 첨부 | `data/attachments/`에 함께 커밋 | 루트 README "구조" |
| 🌐 | 한/영 전환 | 화면 문구 전환 | `js/i18n.js` |
| 🔐 | 접속 게이트 | 코드를 브라우저에서 해시해 비교, leemgs.github.io 공통 허용 상태 공유 | 루트 README "접근 코드" |
| 👀 | 익명 접근·쓰기 | 관리자 설정에서 `auth.js` 플래그를 커밋해 토글 | 루트 README "익명 접근", "익명 쓰기" |

> [!WARNING]
> 접속 게이트는 브라우저에서만 검사하는 **가벼운 차단**입니다. 저장소가 공개라 데이터·설정 파일에 URL로 직접 접근할 수 있으므로 기밀 보호용이 아닙니다(루트 README).

---

## 갱신·실행 단계

```mermaid
sequenceDiagram
    autonumber
    participant DEV as 관리자
    participant APP as app.js
    participant GH as GitHub API
    participant WF as deploy.yml
    participant PG as Pages
    DEV->>APP: ⚙ 관리자 설정에 PAT 입력 (localStorage)
    DEV->>APP: 메모 저장
    APP->>GH: blob → tree → commit → ref
    GH-->>WF: push to main
    WF->>WF: config.js 생성 (token 비움)
    WF->>PG: docs/ 업로드 → 배포 (최대 3회 시도)
```

1. **처음 한 번** — Settings → Pages → Source를 "GitHub Actions"로 둡니다(`deploy.yml` 사전 준비; 워크플로도 best-effort로 전환 시도).
2. **쓰기 활성화** — Fine-grained PAT(Contents: Read and write)를 만들어 ⚙ 관리자 설정 → GitHub 토큰에 붙여넣습니다.
3. **메모 작성** — 오른쪽 아래 **+** → 저장(Git 커밋).
4. **(선택) 로컬 서버** — `node server.js` → <http://localhost:9999> (토큰 없이 로컬 git으로 커밋).
5. **점검** — `node tests/github-write.test.js` 와 `node --check` 문법 검사 (루트 README "점검").

---

## 폴더 트리

```
docs/
├── index.html          잠금화면 + 검색/필터 + 메모 목록 + 작성/관리자 모달
├── config.js           런타임 설정 자리표시자 (배포 시 owner/repo/branch 주입, token 비움)
├── config/access.json  접속 코드 해시 설정
├── assets/site.js      접속 코드 게이트 initAuth()/unlock()
├── css/style.css
├── js/
│   ├── auth.js         ALLOW_ANON / ALLOW_ANON_WRITE / 레거시 PASS_HASH 플래그
│   ├── i18n.js         한국어/영어 문구
│   └── app.js          읽기·커밋, 목록·작성·수정·삭제, 지연 로딩, 검색/필터
└── README.md           이 안내판
```

## 어디서부터 읽을까

1. **메모를 보기만 한다** → Pages 주소 접속 후 접속 코드 입력.
2. **메모를 쓰고 싶다** → [갱신·실행 단계](#갱신실행-단계) 2번(PAT 입력).
3. **데이터가 어떻게 저장되나** → [데이터 흐름](#데이터-흐름), 루트 README "데이터 흐름".
4. **화면을 고치고 싶다** → `js/app.js`(동작), `css/style.css`(모양), `js/i18n.js`(문구).
5. **접속 코드를 바꾸고 싶다** → 루트 README "접속 코드 변경 방법".
