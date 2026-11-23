/* My Memo — access flags.
 *
 * NOTE: The access gate itself now lives in docs/assets/site.js (initAuth/unlock),
 * which checks an entered code against the SHA-256 digests in docs/config/access.json.
 * This file only declares the flags that app.js reads and commits to:
 *   - ALLOW_ANON        : true 이면 site.js 가 잠금화면 없이 누구나 열람을 허용합니다.
 *   - ALLOW_ANON_WRITE  : true 이면 토큰 없이도 저장·수정·삭제를 허용합니다.
 *   - PASS_HASH         : (레거시) ⚙ 관리자 설정의 단일 암호 변경 메뉴가 쓰는 값.
 *                         접속 코드는 access.json 으로 관리하므로 게이트에는 쓰이지 않습니다.
 *
 * ⚠️ 정적 사이트의 "소프트" 접근 제한입니다. 공개 저장소에서 데이터를 직접 읽을 수
 *    있으므로 진짜 보안 경계로 사용하지 마세요.
 */
(function () {
  "use strict";

  // SHA-256 of the access password (레거시: ⚙ 관리자 설정 → 접근 암호 변경)
  var PASS_HASH = "75685048a6cbb5b83c924be356248ea11eb0e1c2f48cec9794d3a72e3850806e";
  window.MYMEMO_PASS_HASH = PASS_HASH;

  // 익명 접근: false 이면 site.js 가 접속 코드(access.json) 게이트를 띄웁니다.
  // (⚙ 관리자 설정 → "익명 접근 허용" 에서 토글되어 이 파일에 커밋됩니다.)
  var ALLOW_ANON = false;
  window.MYMEMO_ALLOW_ANON = ALLOW_ANON;

  // 익명 쓰기: true 이면 토큰 없이도 누구나 저장·수정·삭제할 수 있습니다.
  // (⚙ 관리자 설정 → "익명 쓰기 허용" 에서 토글되어 이 파일에 커밋됩니다.)
  var ALLOW_ANON_WRITE = true;
  window.MYMEMO_ALLOW_ANON_WRITE = ALLOW_ANON_WRITE;
})();
