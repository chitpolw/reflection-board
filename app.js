const WEB_APP_URL =
  'https://script.google.com/macros/s/AKfycbxQoU2rLs9XXykiaFX9cTzhz6PSpzpD8fDI11CuS1w4AaKYxAo16APx1_B9iEH7RsWV/exec';

export const CARD_COLORS = [
  '#FFE66D', // เหลือง
  '#C8F560', // มะนาว
  '#8ECAE6', // ฟ้า
  '#C7B9FF', // ม่วง
  '#FF9EBB', // ชมพู
];

export function getSessionId() {
  const params = new URLSearchParams(window.location.search);
  const fromQuery = (params.get('session') || '').trim();
  if (fromQuery) {
    localStorage.setItem('reflection_session', fromQuery);
    return fromQuery;
  }
  return localStorage.getItem('reflection_session') || 'workshop-01';
}

export async function fetchBoardItems(sessionId) {
  const url = `${WEB_APP_URL}?session_id=${encodeURIComponent(sessionId)}&_t=${Date.now()}`;
  const res = await fetch(url, { method: 'GET' });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'โหลดข้อมูลไม่สำเร็จ');
  return Array.isArray(data.items) ? data.items : [];
}

// ใช้ text/plain เพื่อเลี่ยง CORS preflight ของ Google Apps Script
export async function postAction(payload) {
  const res = await fetch(WEB_APP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'ส่งคำสั่งไม่สำเร็จ');
  return data;
}

export function cacheKey(sessionId) {
  return `reflection_cache_${sessionId}`;
}

export function saveCache(sessionId, items) {
  try {
    sessionStorage.setItem(cacheKey(sessionId), JSON.stringify(items));
  } catch {
    // ข้ามหาก quota เต็ม
  }
}

export function loadCache(sessionId) {
  try {
    const raw = sessionStorage.getItem(cacheKey(sessionId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// ตัวคุมเพลง relax.mp3 แบบ fade นุ่มๆ
export function setupAudioController({ toggleBtn, volumeInput, audioEl }) {
  if (!audioEl || !toggleBtn || !volumeInput) return;

  const savedVol = Number(localStorage.getItem('relax_vol') ?? 0.35);
  const targetVol = Number.isFinite(savedVol) ? Math.min(1, Math.max(0, savedVol)) : 0.35;
  audioEl.volume = 0;
  volumeInput.value = String(targetVol);

  let fadeTimer = null;

  function fadeTo(desiredVol, pauseAtEnd = false) {
    window.clearInterval(fadeTimer);
    fadeTimer = window.setInterval(() => {
      const diff = desiredVol - audioEl.volume;
      if (Math.abs(diff) < 0.03) {
        audioEl.volume = desiredVol;
        window.clearInterval(fadeTimer);
        if (pauseAtEnd) audioEl.pause();
        return;
      }
      audioEl.volume = Math.min(1, Math.max(0, audioEl.volume + Math.sign(diff) * 0.03));
    }, 50);
  }

  toggleBtn.addEventListener('click', async () => {
    const currentSlider = Number(volumeInput.value);
    if (audioEl.paused) {
      try {
        audioEl.volume = 0.02;
        await audioEl.play();
        fadeTo(currentSlider, false);
        toggleBtn.textContent = '⏸ ปิดเพลง';
      } catch {
        toggleBtn.textContent = '▶ กดอีกครั้งเพื่อเล่น';
      }
    } else {
      fadeTo(0, true);
      toggleBtn.textContent = '▶ เล่น relax.mp3';
    }
  });

  volumeInput.addEventListener('input', (e) => {
    const vol = Number(e.target.value);
    localStorage.setItem('relax_vol', String(vol));
    if (!audioEl.paused) {
      window.clearInterval(fadeTimer);
      audioEl.volume = vol;
    }
  });
}