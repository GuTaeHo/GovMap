/** 브라우저에 저장된 화면 설정을 읽는다. */
function readPreference(key, fallback) {
  try {
    return localStorage.getItem('govmap.' + key) ?? fallback;
  } catch {
    // 로컬 파일 또는 개인정보 보호 설정으로 저장소 접근이 제한될 수 있다.
    return fallback;
  }
}

/** 사용자의 화면 선택을 다음 방문에 복원할 수 있도록 저장한다. */
function writePreference(key, value) {
  try {
    localStorage.setItem('govmap.' + key, value);
  } catch {
    // 저장소가 제한되어도 현재 화면의 선택은 정상적으로 유지한다.
  }
}
