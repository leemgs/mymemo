/* My Memo — 간단 접근 코드 게이트 (site.js)
 *
 * 초대받은 사용자만 열람하도록 하는 "소프트" 접근 제한입니다.
 *
 *  - 접속 코드의 SHA-256 해시 목록은 docs/config/access.json 에만 보관합니다
 *    (평문 비밀번호는 저장하지 않음).
 *  - 입력한 코드를 브라우저에서 SHA-256 으로 해시한 뒤 access.json 의 digest 와
 *    비교해, 하나라도 일치하면 sessionStorage 에 접근 허용 상태를 기록합니다.
 *
 * ⚠️ 정적 사이트의 간단한 접근 제한이며, 민감정보 보호 목적이 아닙니다.
 *    해시가 클라이언트에 노출되므로 진짜 보안 경계로 사용하지 마세요.
 *
 * 플래그(ALLOW_ANON 등)는 js/auth.js 가 먼저 로드되어 window 에 노출합니다.
 * 이 파일은 그 플래그를 읽어 게이트를 제어하고, 통과 시 app.js 가 기다리는
 * window.__mymemoUnlocked / "mymemo:unlocked" 이벤트를 발생시킵니다.
 */
(function () {
  "use strict";

  var UNLOCK_KEY = "mymemo_unlocked";
  // access.json 위치: 현재 페이지(docs/index.html) 기준 상대 경로.
  var ACCESS_URL = "config/access.json";

  var screen = document.getElementById("lockScreen");
  var form = document.getElementById("lockForm");
  var input = document.getElementById("lockInput");
  var errEl = document.getElementById("lockError");

  // 입력 코드를 SHA-256 16진 문자열로 변환.
  function sha256Hex(str) {
    var bytes = new TextEncoder().encode(str);
    return crypto.subtle.digest("SHA-256", bytes).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) {
        return ("0" + b.toString(16)).slice(-2);
      }).join("");
    });
  }

  // 허용된 digest 집합을 access.json 에서 로드(1회 캐시).
  var accessPromise = null;
  function loadAccessDigests() {
    if (accessPromise) return accessPromise;
    accessPromise = fetch(ACCESS_URL + "?_=" + new Date().getTime(), { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("access.json HTTP " + r.status);
        return r.json();
      })
      .then(function (cfg) {
        return (cfg.codes || [])
          .map(function (c) { return String(c.digest || "").toLowerCase(); })
          .filter(Boolean);
      });
    return accessPromise;
  }

  // app.js 에 "잠금 해제됨"을 알린다.
  function signalUnlocked() {
    window.__mymemoUnlocked = true;
    window.dispatchEvent(new Event("mymemo:unlocked"));
  }

  // 잠금화면을 숨기고 본문을 표시한다.
  function reveal(animated) {
    if (screen) {
      if (animated) {
        screen.classList.add("unlocked");
        setTimeout(function () { screen.style.display = "none"; }, 350);
      } else {
        screen.style.display = "none";
      }
    }
    document.body.classList.remove("locked");
  }

  // 잘못된 코드 입력 시 흔들기 애니메이션 + 안내.
  function reject() {
    if (errEl) errEl.textContent = "접속 코드가 올바르지 않습니다";
    var card = screen && screen.querySelector(".lock-card");
    if (card) {
      card.classList.remove("shake");
      void card.offsetWidth; // reflow to restart animation
      card.classList.add("shake");
    }
    if (input) { input.value = ""; input.focus(); }
  }

  // 입력한 접속 코드를 검증해 일치하면 잠금을 해제한다.
  function unlock() {
    var val = input ? input.value : "";
    if (!val) { reject(); return; }
    Promise.all([sha256Hex(val), loadAccessDigests()])
      .then(function (res) {
        var hex = res[0], digests = res[1];
        if (digests.indexOf(hex) !== -1) {
          try { sessionStorage.setItem(UNLOCK_KEY, "1"); } catch (e) {}
          reveal(true);
          signalUnlocked();
        } else {
          reject();
        }
      })
      .catch(function () {
        // crypto.subtle 불가(비 HTTPS 등)나 access.json 로드 실패 → 닫힘(fail-closed).
        reject();
      });
  }

  // 게이트 초기화: 익명 접근 허용이거나 이미 이번 세션에서 열렸으면 통과,
  // 그 외에는 잠금화면을 띄우고 폼 제출을 unlock() 에 연결한다.
  function initAuth() {
    var allowAnon = !!window.MYMEMO_ALLOW_ANON;
    var alreadyIn = false;
    try { alreadyIn = sessionStorage.getItem(UNLOCK_KEY) === "1"; } catch (e) {}

    if (allowAnon || alreadyIn) {
      reveal(false);
      window.__mymemoUnlocked = true; // app.js 가 즉시 로드되도록 동기 설정
      return;
    }

    document.body.classList.add("locked");
    loadAccessDigests(); // 미리 받아두어 첫 제출을 빠르게
    setTimeout(function () { try { input.focus(); } catch (e) {} }, 100);
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        unlock();
      });
    }
  }

  // 외부에서 호출/디버그할 수 있도록 노출(선택적).
  window.MYMEMO_SITE = { initAuth: initAuth, unlock: unlock };

  initAuth();
})();
