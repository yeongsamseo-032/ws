# WakeSpeak 기여 가이드 (Contributing Guide)

WakeSpeak 프로젝트에 관심 가져주셔서 감사합니다! 영어 퀴즈 문항 추가, 공휴일 데이터 보정, 갤럭시 One UI 개선 및 버그 리포트를 환영합니다.

## 1. 기여 방법

1. 저장소를 **Fork** 합니다.
2. 작업 브랜치를 생성합니다. (`feat/add-toeic-quizzes`, `fix/holiday-date` 등)
3. 변경 사항을 반영한 뒤 로컬에서 동작을 확인합니다.
   - Windows: `powershell -ExecutionPolicy Bypass -File .\launch-demo.ps1`
   - 브라우저에서 `http://127.0.0.1:4173/` 접속 후 콘솔 오류 없음 확인
4. 변경 내용을 커밋하고 **Pull Request(PR)**를 생성합니다.

## 2. 영어 퀴즈 문항 추가 규칙 (`js/quizzes.js`)

각 퀴즈 항목은 아래 형식을 지켜 주세요.

```js
{
  id: 'd9',                         // 카테고리 접두사 + 번호 (d/v/t/m/q)
  category: 'daily',                // daily | vocab | toeic | math | trivia
  difficulty: 'medium',             // easy | medium | hard
  question: 'What is the opposite of ...?',
  answers: ['modern', 'new'],       // 소문자 권장, 동의어·숫자 표기 모두 허용 가능
  displayAnswer: 'modern',
  hintKo: '한국어 힌트',
  hintEn: "Starts with 'm' (6 letters)",
  example: 'A short natural English example sentence.'
}
```

- 음성인식 오탐을 줄이기 위해 답변은 **짧고 발음이 명확한 영어 단어/구절**로 작성해 주세요.
- 숫자 문제는 숫자와 영문 철자(`'15'`, `'fifteen'`)를 모두 허용하는 것을 권장합니다.

## 3. 대한민국 공휴일 보정 (`js/holidays.js`)

- `KOREAN_HOLIDAYS` 객체는 `YYYY-MM-DD: '공휴일 이름'` 형식을 사용합니다.
- 설날·추석·부처님오신날·대체공휴일·임시공휴일 변경 사항은 관보 또는 공공데이터포털 특일 정보를 근거로 PR에 출처를 함께 남겨 주세요.

## 4. 코드 스타일 및 보안 원칙

- 별도 빌드 도구 없이 동작하는 **Zero-Dependency Vanilla HTML/CSS/JS** 구조를 유지해 주세요.
- 외부 CDN 의존성 추가는 최소화하고, 오프라인 캐시(`sw.js`) 목록을 함께 갱신해 주세요.
- **절대 평문 비밀번호, API 키, 개인 정보를 커밋하지 마세요.**

## 5. 버그 리포트 / 기능 제안

- `.github/ISSUE_TEMPLATE/`의 이슈 템플릿을 이용해 **기기·브라우저 버전, 재현 절차, 예상 동작**을 함께 적어 주세요.
