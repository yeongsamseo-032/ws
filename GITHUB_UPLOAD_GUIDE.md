# WakeSpeak GitHub 업로드 & Pages 배포 상세 가이드

현재 PC에 `git`이 설치되어 있지 않아도 **방법 A(브라우저 드래그 앤 드롭)** 로 3분 안에 GitHub 업로드와 실시간 스마트폰 체험 링크(GitHub Pages)까지 한 번에 끝낼 수 있습니다.

---

## 0단계. 업로드 전 확인 (체크리스트)

업로드할 폴더: **`C:\Users\yeong\WakeSpeak`** (약 3MB, 빌드 불필요)

포함되는 파일:
- 앱 본체: `index.html`, `styles.css`, `manifest.json`, `sw.js`, `.nojekyll`, `.gitignore`
- 실행 스크립트: `start-server.ps1`, `launch-demo.ps1`
- 로직 모듈: `js/` (8개 파일: `app.js`, `audio.js`, `holidays.js`, `musicdb.js`, `quizzes.js`, `security.js`, `speech.js`, `worldclock.js`)
- 나노바나나 디자인 에셋: `assets/` (6개 이미지)
- GitHub 문서: `README.md`, `LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`, `docs/DESIGN.md`, `docs/ANDROID_PORTING.md`, `.github/ISSUE_TEMPLATE/`
- 묶음 압축본: **`C:\Users\yeong\WakeSpeak-GitHub-Upload.zip`** (압축을 풀고 그대로 GitHub에 업로드 가능)

> **참고**: `GITHUB_UPLOAD_GUIDE.md`(이 안내서)는 업로드해도 무방하고, 원치 않으시면 업로드 시 빼셔도 됩니다. 프로젝트 내 모든 파일에 평문 비밀번호나 개인 API 키는 포함되어 있지 않습니다.

---

## 1단계. GitHub 저장소(Repository) 만들기

1. [https://github.com](https://github.com) 에 로그인합니다.
2. 오른쪽 상단 **`+`** 버튼 → **`New repository`** 클릭.
3. 아래와 같이 입력합니다:
   - **Repository name**: `WakeSpeak` (원하는 영문 이름)
   - **Description**: `영어로 퀴즈 정답을 말해야 꺼지는 갤럭시 시계 스타일 알람 앱 (Web/PWA 시연 + Nano Banana UI/UX)`
   - **Visibility**:
     - 무료로 **GitHub Pages(공개 체험 URL)** 를 쓰려면 **`Public`** 선택
     - 코드만 비공개로 보관하려면 **`Private`** 선택 *(GitHub Free 기준 Pages는 Public 저장소에서 무료)*
   - **Initialize this repository with**: 아무것도 체크하지 않음 (**`Add a README file`**, **`.gitignore`**, **`license`** 모두 체크 해제 — 이미 폴더 안에 모두 만들어 두었습니다!)
4. **`Create repository`** 클릭.

---

## 2단계. 파일 업로드하기 (3가지 방법 중 택 1)

### 방법 A) Git 설치 없이 브라우저에서 바로 업로드 ⭐ (가장 쉬움)
> 주의: GitHub 웹 업로더는 **하위 폴더 구조 유지**를 위해 드래그 앤 드롭을 권장합니다. (한 번에 최대 100개 파일까지 가능하며, WakeSpeak은 30개 미만이라 한 번에 올라갑니다.)

1. 방금 만든 빈 저장소 화면에서 **`uploading an existing file`** 링크 클릭.
2. 파일 탐색기에서 **`C:\Users\yeong\WakeSpeak`** 폴더를 엽니다.
3. **`Ctrl + A`** 로 폴더 안의 **모든 파일과 폴더**(`assets`, `docs`, `js`, `.github`, `index.html`, `styles.css`, `README.md` 등)를 전체 선택합니다.
   - *(숨김 파일 `.gitignore`, `.nojekyll`이 안 보이면 탐색기 상단 **보기 → 표시 → 숨긴 항목** 체크)*
4. 선택한 항목을 GitHub 업로드 박스 영역에 **그대로 드래그 앤 드롭**합니다.
   - 만약 웹 브라우저가 `.github` 같은 점(`.`)으로 시작하는 폴더를 누락하면, 아래 **방법 B (GitHub Desktop)** 또는 업로드 후 **`Add file → Create new file`** 로 `.github/ISSUE_TEMPLATE/bug_report.md` 경로를 직접 입력하면 됩니다.
5. 아래 **Commit changes** 칸에 메시지 입력:
   - 예: `feat: initial WakeSpeak Galaxy Clock demo with Nano Banana design`
6. 초록색 **`Commit changes`** 버튼 클릭 → 업로드 완료!

### 방법 B) GitHub Desktop 사용 (추천 — 추후 수정/업데이트 편함)
1. [https://desktop.github.com](https://desktop.github.com) 에서 **GitHub Desktop** 설치 및 로그인.
2. **`File → Add Local Repository...`** → `C:\Users\yeong\WakeSpeak` 선택.
3. "does not appear to be a Git repository" 안내가 뜨면 **`create a repository`** 클릭 → Name `WakeSpeak`, Create 클릭.
4. 왼쪽 아래 **Summary**에 `Initial commit` 입력 → **`Commit to main`** 클릭.
5. 상단 **`Publish repository`** 클릭 → Repository name 확인 후 **`Publish repository`** 클릭 → 완료!

### 방법 C) Git CLI 사용 (Git 설치 후)
Git([https://git-scm.com](https://git-scm.com))을 설치한 뒤 PowerShell에서 아래 순서대로 실행합니다.

```powershell
cd C:\Users\yeong\WakeSpeak
git init
git add .
git commit -m "feat: initial WakeSpeak Galaxy Clock demo"
git branch -M main
git remote add origin https://github.com/<본인_GitHub_아이디>/WakeSpeak.git
git push -u origin main
```

---

## 3단계. GitHub Pages 배포 (실시간 HTTPS 주소 발급)

GitHub Pages를 켜면 **HTTPS 주소**가 생기므로, 실제 **갤럭시 스마트폰 Chrome**에서 **실시간 영어 음성인식(`en-US`)** 과 **홈 화면 앱 추가(PWA)** 를 바로 사용할 수 있습니다!

1. GitHub 저장소 상단 탭에서 **`Settings`** 클릭.
2. 왼쪽 메뉴에서 **`Pages`** 클릭.
3. **Build and deployment** 영역 설정:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` 선택, 폴더는 `/ (root)` 선택
4. **`Save`** 클릭.
5. **1~2분 정도 기다린 뒤 새로고침**하면 상단에 배포 주소가 표시됩니다.
   - 예: `https://<본인_GitHub_아이디>.github.io/WakeSpeak/`

---

## 4단계. 실제 갤럭시 스마트폰에서 테스트 & PWA 설치

1. 갤럭시 스마트폰 **Chrome** (또는 삼성 인터넷)으로 발급된 `https://<아이디>.github.io/WakeSpeak/` 주소에 접속합니다.
2. 우측 상단 **`⋮` → `홈 화면에 추가` (또는 `앱 설치`)** 를 누르면 나노바나나 아이콘으로 홈 화면에 설치됩니다. (설치 시 별도 권한 요구 없음)
3. **`지금 바로 알람 울리기`** → 마이크 버튼 탭 → 브라우저 마이크 허용 → 영어로 퀴즈 정답 말하기 테스트!

---

## 5단계. 업로드 후 자주 발생하는 문제 해결

| 증상 | 해결 방법 |
| --- | --- |
| GitHub Pages에서 404가 뜸 | `Settings → Pages`에서 Branch가 `main` / `/ (root)`인지 확인하고, `index.html`이 저장소 **최상위(root)** 에 있는지 확인 후 1~2분 뒤 다시 접속하세요. |
| README에 이미지가 깨져 보임 | `assets/` 폴더 안의 6개 `.jpg` 파일명이 소문자 그대로 업로드되었는지 확인하세요. |
| 이전 버전 화면이 계속 보임 (캐시) | 서비스 워커(`sw.js`) 캐시 때문입니다. 브라우저에서 `Ctrl + Shift + R` (강력 새로고침) 또는 스마트폰 사이트 데이터 삭제 후 다시 여세요. |
| `file://`에서 마이크가 안 됨 | 브라우저 보안 정책상 마이크는 `localhost` 또는 `https://`에서만 동작합니다. GitHub Pages 주소 또는 `launch-demo.ps1`로 열어주세요. |
| 웹 업로드 시 `.github` 폴더가 빠짐 | GitHub Desktop(방법 B)을 사용하면 숨김 파일·하위 폴더까지 누락 없이 업로드됩니다. |
