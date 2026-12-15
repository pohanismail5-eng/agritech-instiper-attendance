// =====================================================================
// SERVICE ABSENSI, ROTASI & LOGBOOK PRAKTIKUM (REALTIME MULTI-DEVICE)
// AGRICULTURAL ENGINEERING OPEN TECHNOLOGY INNOVATION - INSTIPER YOGYAKARTA
// =====================================================================
import { 
  db, 
  isFirebaseConfigured, 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  onSnapshot 
} from '../config/firebase';
import { 
  DEFAULT_QUIZ_QUESTIONS, 
  DEFAULT_WAVES, 
  PRACTICUM_GROUPS, 
  GROUP_MAX_CAPACITY,
  playNotificationSound
} from '../config/constants';
import BACKUP_STUDENTS from '../data/backupStudents.json';

const STORAGE_KEY = 'instiper_attendance_records_v6';
const STORAGE_KEY_QUIZ = 'instiper_quiz_questions_bank_v5';
const STORAGE_KEY_TOMBSTONES = 'instiper_deleted_tombstones_v5';
const STORAGE_KEY_WAVES = 'instiper_practicum_waves_v5';
const STORAGE_KEY_ACTIVE_WAVE = 'instiper_active_wave_v5';
const STORAGE_KEY_LAST_CLEAR = 'instiper_last_clear_ts_v6';
const STORAGE_KEY_MANUAL_CLEAR = 'instiper_manual_cleared_v6';

const BROADCAST_CHANNEL = 'instiper_agritech_attendance_sync_v6';
const CLOUD_SYNC_TOPIC = 'instiper_agritech_2026_live_v6';
const CLOUD_NTFY_URL = `https://ntfy.sh/${CLOUD_SYNC_TOPIC}`;

// Inisialisasi BroadcastChannel untuk sinkronisasi antar-tab di perangkat yang sama
let broadcastChannel = null;
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  broadcastChannel = new BroadcastChannel(BROADCAST_CHANNEL);
}

// Data Bawaan (Seed / Fallback dari backup_data_mahasiswa.json)
export const INITIAL_DUMMY_STUDENTS = Array.isArray(BACKUP_STUDENTS) ? BACKUP_STUDENTS : [];

// =====================================================================
// TOMBSTONE REGISTRY (ANTI-MUNCUL KEMBALI DATA YANG SUDAH DIHAPUS)
// =====================================================================

export const getTombstones = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TOMBSTONES);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch (e) {
    return new Set();
  }
};

export const addTombstone = (studentId) => {
  if (!studentId) return;
  try {
    const tombstones = getTombstones();
    tombstones.add(studentId);
    localStorage.setItem(STORAGE_KEY_TOMBSTONES, JSON.stringify(Array.from(tombstones)));
  } catch (e) {
    console.warn("Gagal menyimpan tombstone:", e);
  }
};

export const clearTombstones = () => {
  try {
    localStorage.removeItem(STORAGE_KEY_TOMBSTONES);
  } catch (e) {}
};

// =====================================================================
// PENGELOLAAN GELOMBANG (WAVE / BATCH)
// =====================================================================

export const getAvailableWaves = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_WAVES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {}
  return DEFAULT_WAVES;
};

export const saveAvailableWaves = (waves) => {
  try {
    localStorage.setItem(STORAGE_KEY_WAVES, JSON.stringify(waves));
    if (broadcastChannel) {
      broadcastChannel.postMessage({ type: 'WAVES_UPDATED', waves, timestamp: Date.now() });
    }
  } catch (e) {}
};

export const getActiveWave = () => {
  try {
    const active = localStorage.getItem(STORAGE_KEY_ACTIVE_WAVE);
    if (active) return active;
  } catch (e) {}
  return DEFAULT_WAVES[0] || 'Gelombang 1 (07.30 – 09.30 WIB)';
};

export const saveActiveWave = (wave) => {
  try {
    localStorage.setItem(STORAGE_KEY_ACTIVE_WAVE, wave);
    if (broadcastChannel) {
      broadcastChannel.postMessage({ type: 'ACTIVE_WAVE_UPDATED', wave, timestamp: Date.now() });
    }
  } catch (e) {}
};

// =====================================================================
// DATA MAHASISWA & LOCAL CACHE
// =====================================================================

export const getLocalAttendances = () => {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // Fallback ke versi storage sebelumnya jika ada
      raw = localStorage.getItem('instiper_attendance_records_v5') || 
            localStorage.getItem('instiper_attendance_records_v4');
      if (raw) {
        localStorage.setItem(STORAGE_KEY, raw);
      }
    }

    let parsed = raw ? JSON.parse(raw) : [];
    const tombstones = getTombstones();
    const wasManuallyCleared = localStorage.getItem(STORAGE_KEY_MANUAL_CLEAR) === 'true';

    // Seed otomatis dari data backup jika localStorage masih kosong (dan tidak baru saja dikosongkan manual)
    if ((!Array.isArray(parsed) || parsed.length === 0) && !wasManuallyCleared && INITIAL_DUMMY_STUDENTS.length > 0) {
      parsed = INITIAL_DUMMY_STUDENTS.filter(item => item && item.id && !tombstones.has(item.id));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    }

    if (!Array.isArray(parsed)) return [];
    
    return parsed.filter(item => {
      if (!item || !item.id || tombstones.has(item.id)) return false;
      const nama = item.nama || '';
      return (
        !nama.includes("Bagas Pratama") &&
        !nama.includes("Dewi Sekar") &&
        !nama.includes("Ahmad Rizky") &&
        !nama.includes("Siti Nurhaliza")
      );
    });
  } catch (err) {
    console.error("Gagal parse local attendances", err);
    return [];
  }
};

export const saveLocalAttendances = (list) => {
  try {
    const tombstones = getTombstones();
    const cleanList = (list || []).filter(item => item && item.id && !tombstones.has(item.id));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanList));
    if (broadcastChannel) {
      broadcastChannel.postMessage({ type: 'ATTENDANCE_UPDATED', timestamp: Date.now() });
    }
  } catch (err) {
    console.error("Gagal simpan ke localStorage", err);
  }
};

// Hitung Sisa Kuota Kelompok Real-Time per Gelombang (Maks 11 per kelompok)
export const getGroupRemainingSeats = (wave, group, attendancesList = null) => {
  const list = attendancesList || getLocalAttendances();
  const tombstones = getTombstones();
  
  const targetWave = wave || getActiveWave();
  const count = list.filter(item => 
    item && item.id && !tombstones.has(item.id) &&
    (item.gelombang || '').trim() === targetWave.trim() &&
    (item.kelompok || '').trim() === group.trim()
  ).length;

  const rem = Math.max(0, GROUP_MAX_CAPACITY - count);
  
  // Return enhanced Number object that displays as integer in templates
  // while still providing .count, .max, .remaining, and .isFull properties
  const quota = new Number(rem);
  quota.count = count;
  quota.max = GROUP_MAX_CAPACITY;
  quota.remaining = rem;
  quota.isFull = rem <= 0;
  return quota;
};

// Helper membaca Bank Soal Quiz dari LocalStorage
export const getLocalQuizQuestions = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_QUIZ);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn("Gagal membaca soal kuis dari localStorage", e);
  }
  return DEFAULT_QUIZ_QUESTIONS;
};

export const saveLocalQuizQuestions = (questions) => {
  try {
    localStorage.setItem(STORAGE_KEY_QUIZ, JSON.stringify(questions));
    if (broadcastChannel) {
      broadcastChannel.postMessage({ type: 'QUIZ_UPDATED', questions, timestamp: Date.now() });
    }
  } catch (e) {
    console.warn("Gagal menyimpan soal kuis ke localStorage", e);
  }
};

export const formatTimeIndo = (date = new Date()) => {
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }) + " WIB";
};

export const formatDateIndo = (date = new Date()) => {
  return date.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
};

// =====================================================================
// SINKRONISASI CLOUD REALTIME TERPUSAT
// =====================================================================

export const pushStudentUpdateToCloud = async (record) => {
  const tombstones = getTombstones();
  if (tombstones.has(record.id)) return;

  if (isFirebaseConfigured() && db) {
    try {
      await setDoc(doc(db, "attendances", record.id), record, { merge: true });
    } catch (e) {
      console.warn("Gagal simpan ke Firebase:", e);
    }
  }

  try {
    let payload = {
      type: 'STUDENT_UPDATE',
      studentId: record.id,
      record: record,
      timestamp: Date.now()
    };
    let jsonStr = JSON.stringify(payload);

    // Amankan agar payload tidak pernah melebihi 4,000 bytes (batas text inline ntfy)
    // Jika lebih besar, kirim payload tanpa foto sehingga record tetap 100% diterima instan
    if (jsonStr.length > 3900 && record.foto) {
      payload = {
        type: 'STUDENT_UPDATE',
        studentId: record.id,
        record: { ...record, foto: null },
        timestamp: Date.now()
      };
      jsonStr = JSON.stringify(payload);
    }

    await fetch(CLOUD_NTFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: jsonStr
    });
  } catch (err) {
    console.warn("Gagal broadcast ke Cloud topic:", err);
  }
};

export const pushDeleteStudentToCloud = async (studentId) => {
  if (isFirebaseConfigured() && db) {
    try {
      await deleteDoc(doc(db, "attendances", studentId));
      await setDoc(doc(db, "tombstones", studentId), { id: studentId, deletedAt: new Date().toISOString() });
    } catch (e) {
      console.warn("Gagal delete doc dari Firebase:", e);
    }
  }

  try {
    await fetch(CLOUD_NTFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'DELETE_STUDENT',
        studentId: studentId,
        timestamp: Date.now()
      })
    });
  } catch (err) {
    console.warn("Gagal broadcast delete student:", err);
  }
};

export const pushClearDatabaseToCloud = async () => {
  try {
    await fetch(CLOUD_NTFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'CLEAR_DATABASE',
        timestamp: Date.now()
      })
    });
  } catch (err) {
    console.warn("Gagal broadcast clear database:", err);
  }
};

export const pushQuizUpdateToCloud = async (questions) => {
  if (isFirebaseConfigured() && db) {
    try {
      await setDoc(doc(db, "config", "quizQuestions"), { 
        questions, 
        updatedAt: new Date().toISOString() 
      }, { merge: true });
    } catch (e) {
      console.warn("Gagal simpan soal quiz ke Firebase:", e);
    }
  }

  try {
    await fetch(CLOUD_NTFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'QUIZ_QUESTIONS_UPDATE',
        questions: questions,
        timestamp: Date.now()
      })
    });
  } catch (err) {
    console.warn("Gagal broadcast soal quiz ke Cloud:", err);
  }
};

export const pushWavesUpdateToCloud = async (waves, activeWave) => {
  if (isFirebaseConfigured() && db) {
    try {
      await setDoc(doc(db, "config", "wavesConfig"), { 
        waves, 
        activeWave, 
        updatedAt: new Date().toISOString() 
      }, { merge: true });
    } catch (e) {
      console.warn("Gagal simpan gelombang ke Firebase:", e);
    }
  }

  try {
    await fetch(CLOUD_NTFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'WAVES_CONFIG_UPDATE',
        waves: waves,
        activeWave: activeWave,
        timestamp: Date.now()
      })
    });
  } catch (err) {
    console.warn("Gagal broadcast konfigurasi gelombang ke Cloud:", err);
  }
};

// =====================================================================
// KONTROL MULAI JADWAL ROTASI OLEH ADMIN (FLEKSIBEL TERHADAP KETERLAMBATAN)
// =====================================================================

export const getWaveRotationStatus = (wave) => {
  const targetWave = wave || getActiveWave();
  try {
    const raw = localStorage.getItem(`rotation_schedule_${targetWave}`);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {}
  return {
    isStarted: false,
    startTime: null,
    currentRound: 1,
    wave: targetWave
  };
};

export const setWaveRotationStatus = async (wave, statusData) => {
  const targetWave = wave || getActiveWave();
  const current = getWaveRotationStatus(targetWave);
  const updated = {
    ...current,
    ...statusData,
    wave: targetWave,
    timestamp: Date.now()
  };

  localStorage.setItem(`rotation_schedule_${targetWave}`, JSON.stringify(updated));

  if (broadcastChannel) {
    broadcastChannel.postMessage({
      type: 'ROTATION_STATUS_UPDATE',
      wave: targetWave,
      status: updated
    });
  }

  try {
    await fetch(CLOUD_NTFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'ROTATION_STATUS_UPDATE',
        wave: targetWave,
        status: updated,
        timestamp: Date.now()
      })
    });
  } catch (e) {}

  return updated;
};

// Listener perubahan status jadwal rotasi
export const onRotationStatusChange = (callback) => {
  const handler = (e) => {
    if (e.data && e.data.type === 'ROTATION_STATUS_UPDATE') {
      callback(e.data.status, e.data.wave);
    }
  };
  if (broadcastChannel) {
    broadcastChannel.addEventListener('message', handler);
  }
  return () => {
    if (broadcastChannel) {
      broadcastChannel.removeEventListener('message', handler);
    }
  };
};

// Broadcast Peringatan Pindah Stasiun (Admin & Coass)
export const broadcastStationAlert = async (titleOrObj, messageStr, options = {}) => {
  try {
    playNotificationSound('alarm');
  } catch (e) {}

  let title = 'PERINGATAN WAKTU ROTASI';
  let message = 'Waktu 20 menit stasiun telah habis! Seluruh kelompok segera berpindah stasiun.';
  let stationCode = null;
  let targetGroup = null;
  let wave = null;

  if (typeof titleOrObj === 'object' && titleOrObj !== null) {
    title = titleOrObj.title || title;
    message = titleOrObj.message || message;
    stationCode = titleOrObj.stationCode;
    targetGroup = titleOrObj.targetGroup;
    wave = titleOrObj.wave;
  } else if (typeof titleOrObj === 'string') {
    title = titleOrObj;
    if (messageStr) message = messageStr;
    if (options.stationCode) stationCode = options.stationCode;
    if (options.targetGroup) targetGroup = options.targetGroup;
    if (options.wave) wave = options.wave;
  }

  const payload = {
    type: 'ROTATION_ALERT',
    title,
    message,
    stationCode,
    targetGroup,
    wave,
    timestamp: Date.now()
  };

  if (broadcastChannel) {
    broadcastChannel.postMessage(payload);
  }

  try {
    await fetch(CLOUD_NTFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (e) {}
};

// Listener untuk Alert Pindah Stasiun
export const onStationAlert = (callback) => {
  const handler = (e) => {
    if (e.data && e.data.type === 'ROTATION_ALERT') {
      callback(e.data);
    }
  };
  if (broadcastChannel) {
    broadcastChannel.addEventListener('message', handler);
  }
  return () => {
    if (broadcastChannel) {
      broadcastChannel.removeEventListener('message', handler);
    }
  };
};

// Broadcast Status Quiz Serentak (Mulai / Terkunci per Gelombang)
export const setWaveQuizSyncStatus = async (wave, isUnlocked) => {
  const key = `quiz_sync_status_${wave}`;
  localStorage.setItem(key, JSON.stringify({ isUnlocked, timestamp: Date.now() }));
  if (broadcastChannel) {
    broadcastChannel.postMessage({ type: 'QUIZ_SYNC_STATUS', wave, isUnlocked });
  }
  try {
    await fetch(CLOUD_NTFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'QUIZ_SYNC_STATUS',
        wave,
        isUnlocked,
        timestamp: Date.now()
      })
    });
  } catch (e) {}
};

export const getWaveQuizSyncStatus = (wave) => {
  try {
    const raw = localStorage.getItem(`quiz_sync_status_${wave}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Boolean(parsed.isUnlocked);
    }
  } catch (e) {}
  return false; // Default: Terkunci sebelum diaktifkan admin
};

// Simpan Pemenang Tie-Breaker Spinner (Juara 1, 2, 3) per Gelombang
export const saveWaveWinners = async (wave, winners) => {
  const key = `wave_winners_${wave}`;
  localStorage.setItem(key, JSON.stringify(winners));
  if (broadcastChannel) {
    broadcastChannel.postMessage({ type: 'WAVE_WINNERS_UPDATE', wave, winners });
  }
  try {
    await fetch(CLOUD_NTFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'WAVE_WINNERS_UPDATE',
        wave,
        winners,
        timestamp: Date.now()
      })
    });
  } catch (e) {}
};

export const getWaveWinners = (wave) => {
  try {
    const raw = localStorage.getItem(`wave_winners_${wave}`);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return { juara1: null, juara2: null, juara3: null };
};

// =====================================================================
// API & SERVICE UTAMA
// =====================================================================

export const isStudentNameDuplicate = (nama, existingList = null) => {
  if (!nama) return false;
  const target = nama.trim().toLowerCase();
  const list = existingList || getLocalAttendances();
  const tombstones = getTombstones();
  return list.some(item => 
    item && item.id && !tombstones.has(item.id) &&
    item.nama && item.nama.trim().toLowerCase() === target
  );
};

export const isStudentNimDuplicate = (nim, existingList = null) => {
  if (!nim) return false;
  const target = nim.trim().toLowerCase();
  const list = existingList || getLocalAttendances();
  const tombstones = getTombstones();
  return list.some(item => 
    item && item.id && !tombstones.has(item.id) &&
    item.nim && item.nim.trim().toLowerCase() === target
  );
};

/**
 * Berlangganan data absensi, soal kuis, gelombang, dan peringatan rotasi realtime
 */
export const subscribeAttendanceRecords = (
  onAttendancesCallback, 
  onQuizCallback, 
  onWavesCallback, 
  onActiveWaveCallback,
  onAlertCallback,
  onQuizSyncCallback
) => {
  const localList = getLocalAttendances();
  onAttendancesCallback(localList);

  const localQuiz = getLocalQuizQuestions();
  if (typeof onQuizCallback === 'function') onQuizCallback(localQuiz);

  const localWaves = getAvailableWaves();
  if (typeof onWavesCallback === 'function') onWavesCallback(localWaves);

  const localActiveWave = getActiveWave();
  if (typeof onActiveWaveCallback === 'function') onActiveWaveCallback(localActiveWave);

  let isSubscribed = true;
  let eventSource = null;
  const studentMap = new Map();
  let latestQuizTimestamp = 0;
  let latestWavesTimestamp = 0;

  localList.forEach(s => studentMap.set(s.id, s));

  // Handler parsing & dispatch payload dari Cloud
  const processEnvelope = async (envelope) => {
    if (!envelope) return;
    let payload = null;

    if (envelope.attachment && envelope.attachment.url) {
      try {
        const attRes = await fetch(envelope.attachment.url);
        payload = await attRes.json();
      } catch (e) {
        console.warn("Gagal load attachment payload:", e);
      }
    } else if (envelope.message) {
      try {
        payload = JSON.parse(envelope.message);
      } catch (e) {
        // Not a JSON message, skip safely
      }
    }

    if (!payload || !payload.type) return;
    const currentTombstones = getTombstones();

    if (payload.type === 'CLEAR_DATABASE') {
      // Abaikan sinyal CLEAR_DATABASE dari riwayat ntfy.sh agar data mahasiswa lokal tidak terhapus otomatis
      return;
    } 
    else if (payload.type === 'DELETE_STUDENT' && payload.studentId) {
      addTombstone(payload.studentId);
      studentMap.delete(payload.studentId);
      
      const currentList = getLocalAttendances().filter(s => s.id !== payload.studentId);
      saveLocalAttendances(currentList);
      onAttendancesCallback(Array.from(studentMap.values()).sort((a, b) => (b.checkInTimestamp || 0) - (a.checkInTimestamp || 0)));
    } 
    else if (payload.type === 'STUDENT_UPDATE' && payload.record) {
      if (!currentTombstones.has(payload.record.id)) {
        const rec = {
          ...payload.record,
          gelombang: payload.record.gelombang || 'Gelombang 1 (07.30 – 09.30 WIB)',
          kelompok: payload.record.kelompok || 'Kelompok 1'
        };
        studentMap.set(rec.id, rec);
        const updatedList = Array.from(studentMap.values());
        updatedList.sort((a, b) => (b.checkInTimestamp || 0) - (a.checkInTimestamp || 0));
        saveLocalAttendances(updatedList);
        onAttendancesCallback(updatedList);
      }
    }
    else if (payload.type === 'QUIZ_QUESTIONS_UPDATE' && Array.isArray(payload.questions)) {
      const qTimestamp = payload.timestamp || 0;
      if (qTimestamp >= latestQuizTimestamp) {
        latestQuizTimestamp = qTimestamp;
        saveLocalQuizQuestions(payload.questions);
        if (typeof onQuizCallback === 'function') {
          onQuizCallback(payload.questions);
        }
      }
    }
    else if (payload.type === 'WAVES_CONFIG_UPDATE') {
      const wTimestamp = payload.timestamp || 0;
      if (wTimestamp >= latestWavesTimestamp) {
        latestWavesTimestamp = wTimestamp;
        if (Array.isArray(payload.waves) && payload.waves.length > 0) {
          saveAvailableWaves(payload.waves);
          if (typeof onWavesCallback === 'function') onWavesCallback(payload.waves);
        }
        if (payload.activeWave) {
          saveActiveWave(payload.activeWave);
          if (typeof onActiveWaveCallback === 'function') onActiveWaveCallback(payload.activeWave);
        }
      }
    }
    else if (payload.type === 'ROTATION_ALERT') {
      try { playNotificationSound('alarm'); } catch (e) {}
      if (typeof onAlertCallback === 'function') {
        onAlertCallback(payload);
      }
    }
    else if (payload.type === 'QUIZ_SYNC_STATUS') {
      localStorage.setItem(`quiz_sync_status_${payload.wave}`, JSON.stringify({ isUnlocked: payload.isUnlocked, timestamp: payload.timestamp }));
      if (typeof onQuizSyncCallback === 'function') {
        onQuizSyncCallback(payload);
      }
    }
    else if (payload.type === 'ROTATION_STATUS_UPDATE' && payload.status) {
      localStorage.setItem(`rotation_schedule_${payload.wave}`, JSON.stringify(payload.status));
    }
    else if (payload.type === 'REQUEST_ATTENDANCE_SYNC') {
      const localRecords = getLocalAttendances();
      if (localRecords.length > 0) {
        localRecords.forEach((rec, idx) => {
          setTimeout(() => {
            pushStudentUpdateToCloud(rec);
          }, idx * 100);
        });
      }
    }
  };

  // 1. Polling Instan ke Cloud saat pertama kali halaman dimuat (HTTP GET)
  const pollCloudHistory = async () => {
    try {
      const res = await fetch(`${CLOUD_NTFY_URL}/json?poll=1&since=all`);
      if (!res.ok) return;
      const text = await res.text();
      const lines = text.split('\n').filter(l => l.trim().length > 0);
      for (const line of lines) {
        try {
          const envelope = JSON.parse(line);
          await processEnvelope(envelope);
        } catch (e) {}
      }
    } catch (err) {
      console.warn("Polling cloud history:", err);
    }
  };

  pollCloudHistory();

  // 2. Polling berkala (setiap 60 detik) sebagai backup berkala tanpa membebani limit
  const pollInterval = setInterval(() => {
    if (!isSubscribed) return;
    pollCloudHistory();
  }, 60000);

  // 3. Listener Realtime Server-Sent Events (SSE)
  if (typeof window !== 'undefined' && 'EventSource' in window) {
    try {
      eventSource = new EventSource(`${CLOUD_NTFY_URL}/sse?since=all`);
      
      eventSource.onmessage = async (event) => {
        if (!isSubscribed || !event.data) return;
        try {
          const envelope = JSON.parse(event.data);
          await processEnvelope(envelope);
        } catch (err) {
          console.warn("Gagal process SSE message:", err);
        }
      };

      eventSource.onerror = () => {};
    } catch (e) {
      console.warn("EventSource SSE gagal diinisialisasi:", e);
    }
  }

  // Listener Firebase Firestore jika aktif
  let unsubscribeFirebase = null;
  if (isFirebaseConfigured() && db) {
    try {
      const q = collection(db, "attendances");
      unsubscribeFirebase = onSnapshot(q, (snapshot) => {
        const records = [];
        const tombstones = getTombstones();
        snapshot.forEach((docSnap) => {
          if (!tombstones.has(docSnap.id)) {
            records.push({ 
              id: docSnap.id, 
              ...docSnap.data()
            });
          }
        });
        records.sort((a, b) => (b.checkInTimestamp || 0) - (a.checkInTimestamp || 0));
        saveLocalAttendances(records);
        onAttendancesCallback(records);
      });
    } catch (e) {}
  }

  const handleLocalUpdate = (e) => {
    onAttendancesCallback(getLocalAttendances());
    if (typeof onQuizCallback === 'function') onQuizCallback(getLocalQuizQuestions());
    if (typeof onWavesCallback === 'function') onWavesCallback(getAvailableWaves());
    if (typeof onActiveWaveCallback === 'function') onActiveWaveCallback(getActiveWave());
  };
  if (broadcastChannel) broadcastChannel.addEventListener('message', handleLocalUpdate);
  window.addEventListener('storage', handleLocalUpdate);
  window.addEventListener('instiper-attendance-updated', handleLocalUpdate);

  return () => {
    isSubscribed = false;
    clearInterval(pollInterval);
    if (eventSource) eventSource.close();
    if (unsubscribeFirebase) unsubscribeFirebase();
    if (broadcastChannel) broadcastChannel.removeEventListener('message', handleLocalUpdate);
    window.removeEventListener('storage', handleLocalUpdate);
    window.removeEventListener('instiper-attendance-updated', handleLocalUpdate);
  };
};

/**
 * 1. CHECK-IN MAHASISWA
 * Dilengkapi validasi anti-duplikasi, kuota kelompok (maks 11), dan foto selfie wajah
 */
export const checkInStudent = async (studentInfo) => {
  const cleanNama = (studentInfo.nama || '').trim();
  const cleanNim = (studentInfo.nim || '').trim();
  const assignedWave = (studentInfo.gelombang || getActiveWave() || DEFAULT_WAVES[0]).trim();
  const assignedKelompok = (studentInfo.kelompok || 'Kelompok 1').trim();
  const fotoWajah = studentInfo.foto || null;

  if (!fotoWajah) {
    throw new Error("Wajib mengambil foto wajah (selfie) langsung melalui kamera perangkat sebelum melakukan Check-In.");
  }

  // 1. Validasi Anti-Duplikasi Nama & NIM
  const currentList = getLocalAttendances();
  const targetLower = cleanNama.toLowerCase();
  const targetNimLower = cleanNim.toLowerCase();
  const tombstones = getTombstones();
  
  const isDuplicate = currentList.some(item => 
    item && item.id && !tombstones.has(item.id) &&
    (item.nama || '').trim().toLowerCase() === targetLower
  );

  if (isDuplicate) {
    throw new Error("Nama peserta sudah terdaftar dan tidak dapat digunakan untuk masuk kembali.");
  }

  const isDuplicateNim = currentList.some(item => 
    item && item.id && !tombstones.has(item.id) &&
    (item.nim || '').trim().toLowerCase() === targetNimLower
  );

  if (isDuplicateNim) {
    throw new Error("Nomor Induk Mahasiswa (NIM) sudah terdaftar dalam sistem.");
  }

  // 2. Validasi Kuota Kelompok (Siapa Cepat Dia Dapat - Maksimal 11)
  const quota = getGroupRemainingSeats(assignedWave, assignedKelompok, currentList);
  if (quota.isFull) {
    throw new Error(`Kuota ${assignedKelompok} pada ${assignedWave} sudah penuh (maksimal 11 peserta). Silakan pilih kelompok lain.`);
  }

  const now = new Date();
  const studentId = `std-${cleanNim.replace(/[^a-zA-Z0-9]/g, '')}-${now.getTime()}`;
  
  const record = {
    id: studentId,
    nama: cleanNama,
    nim: cleanNim,
    prodi: studentInfo.prodi,
    gelombang: assignedWave,
    kelompok: assignedKelompok,
    foto: fotoWajah,
    status: 'check_in',
    checkInTime: formatTimeIndo(now),
    checkInDate: formatDateIndo(now),
    checkInTimestamp: now.getTime(),
    checkOutTime: null,
    checkOutTimestamp: null,
    durationMinutes: null,
    quizScore: null,
    quizTotal: null,
    quizAnswers: [],
    quizViolations: 0,
    quizDisqualified: false,
    quizGps: null,
    objectiveScores: {}, // { 'A': { score: 85, keaktifan: 40, pemahaman: 45 } }
    objectiveScoreAverage: null,
    logbook: [],
    verifiedBy: null,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString()
  };

  const updated = [record, ...currentList.filter(item => item.id !== studentId)];
  saveLocalAttendances(updated);

  localStorage.setItem('instiper_active_student_session', JSON.stringify(record));

  // Push langsung ke Cloud agar detik itu juga tampil di laptop Admin & Coass
  await pushStudentUpdateToCloud(record);

  return record;
};

/**
 * 2. UPDATE LOGBOOK EKSPLORASI ALAT
 */
export const updateStudentLogbook = async (studentId, logbookItems) => {
  const list = getLocalAttendances();
  let current = list.find(s => s.id === studentId);
  
  if (!current) {
    const rawSession = localStorage.getItem('instiper_active_student_session');
    if (rawSession) current = JSON.parse(rawSession);
  }

  const updatedRecord = {
    ...(current || {}),
    id: studentId,
    status: (current?.status === 'check_in' || !current?.status) ? 'logbook_done' : current.status,
    logbook: logbookItems,
    updatedAt: new Date().toISOString()
  };

  const updatedList = [
    updatedRecord,
    ...list.filter(item => item.id !== studentId)
  ];
  saveLocalAttendances(updatedList);

  localStorage.setItem('instiper_active_student_session', JSON.stringify(updatedRecord));

  await pushStudentUpdateToCloud(updatedRecord);
  return updatedRecord;
};

/**
 * 3. SUBMIT HASIL QUIZ DENGAN STATUS PELANGGARAN & GPS
 */
export const submitStudentQuiz = async (studentId, score, answers, totalQuestions, meta = {}) => {
  const list = getLocalAttendances();
  let current = list.find(s => s.id === studentId);
  if (!current) {
    const rawSession = localStorage.getItem('instiper_active_student_session');
    if (rawSession) current = JSON.parse(rawSession);
  }

  const updatedRecord = {
    ...(current || {}),
    id: studentId,
    status: (current?.status === 'logbook_done' || current?.status === 'check_in') ? 'quiz_done' : current?.status,
    quizScore: score,
    quizTotal: totalQuestions,
    quizAnswers: answers,
    quizCompletedAt: formatTimeIndo(new Date()),
    quizViolations: meta.violations || current?.quizViolations || 0,
    quizDisqualified: meta.isDisqualified || false,
    quizGps: meta.gps || current?.quizGps || null,
    updatedAt: new Date().toISOString()
  };

  const updatedList = [
    updatedRecord,
    ...list.filter(item => item.id !== studentId)
  ];
  saveLocalAttendances(updatedList);

  localStorage.setItem('instiper_active_student_session', JSON.stringify(updatedRecord));

  await pushStudentUpdateToCloud(updatedRecord);
  return updatedRecord;
};

/**
 * Catat Pelanggaran Pindah Tab Secara Realtime
 */
export const recordQuizViolation = async (studentId, violations, isDisqualified = false) => {
  const list = getLocalAttendances();
  const current = list.find(s => s.id === studentId);
  if (!current) return;

  const updatedRecord = {
    ...current,
    quizViolations: violations,
    quizDisqualified: isDisqualified,
    updatedAt: new Date().toISOString()
  };

  const updatedList = [
    updatedRecord,
    ...list.filter(item => item.id !== studentId)
  ];
  saveLocalAttendances(updatedList);
  await pushStudentUpdateToCloud(updatedRecord);
  return updatedRecord;
};

/**
 * 4. SUBMIT PENILAIAN OBJEKTIF DARI COASS / FASILITATOR STASIUN
 */
export const submitCoassEvaluation = async (studentId, evaluationData) => {
  const list = getLocalAttendances();
  const current = list.find(s => s.id === studentId);
  if (!current) return null;

  const stationCode = evaluationData.stationCode || 'A';
  const existingScores = current.objectiveScores || {};

  const updatedScores = {
    ...existingScores,
    [stationCode]: {
      keaktifan: parseInt(evaluationData.keaktifan) || 0,
      pemahaman: parseInt(evaluationData.pemahaman) || 0,
      totalScore: (parseInt(evaluationData.keaktifan) || 0) + (parseInt(evaluationData.pemahaman) || 0),
      coassName: evaluationData.coassName || 'Coass',
      stationName: evaluationData.stationName || `Stasiun ${stationCode}`,
      submittedAt: formatTimeIndo(new Date())
    }
  };

  const values = Object.values(updatedScores).map(v => v.totalScore);
  const avgScore = values.length > 0 ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0;

  const updatedRecord = {
    ...current,
    objectiveScores: updatedScores,
    objectiveScoreAverage: avgScore,
    updatedAt: new Date().toISOString()
  };

  const updatedList = [
    updatedRecord,
    ...list.filter(s => s.id !== studentId)
  ];
  saveLocalAttendances(updatedList);
  await pushStudentUpdateToCloud(updatedRecord);
  return updatedRecord;
};

/**
 * Ceklis Kehadiran Kelompok di Stasiun oleh Coass
 */
export const toggleGroupStationCheck = async (wave, stationCode, groupName, attended) => {
  const key = `coass_check_${wave}_${stationCode}_${groupName}`;
  localStorage.setItem(key, JSON.stringify({ attended, timestamp: Date.now() }));
  if (broadcastChannel) {
    broadcastChannel.postMessage({ type: 'COASS_CHECK_TOGGLE', wave, stationCode, groupName, attended });
  }
  try {
    await fetch(CLOUD_NTFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'COASS_CHECK_TOGGLE',
        wave,
        stationCode,
        groupName,
        attended,
        timestamp: Date.now()
      })
    });
  } catch (e) {}
};

export const getGroupStationCheck = (wave, stationCode, groupName) => {
  try {
    const raw = localStorage.getItem(`coass_check_${wave}_${stationCode}_${groupName}`);
    if (raw) return JSON.parse(raw).attended;
  } catch (e) {}
  return false;
};

/**
 * 5. CHECK-OUT MAHASISWA
 */
export const checkOutStudent = async (studentId) => {
  const list = getLocalAttendances();
  let current = list.find(s => s.id === studentId);
  if (!current) {
    const rawSession = localStorage.getItem('instiper_active_student_session');
    if (rawSession) current = JSON.parse(rawSession);
  }

  const now = new Date();
  const checkOutTimestamp = now.getTime();
  
  let durationMinutes = 0;
  if (current?.checkInTimestamp) {
    const diffMs = checkOutTimestamp - current.checkInTimestamp;
    durationMinutes = Math.max(1, Math.round(diffMs / (1000 * 60)));
  }

  const updatedRecord = {
    ...(current || {}),
    id: studentId,
    status: 'checked_out',
    checkOutTime: formatTimeIndo(now),
    checkOutDate: formatDateIndo(now),
    checkOutTimestamp: checkOutTimestamp,
    durationMinutes: durationMinutes,
    updatedAt: now.toISOString()
  };

  const updatedList = [
    updatedRecord,
    ...list.filter(item => item.id !== studentId)
  ];
  saveLocalAttendances(updatedList);

  localStorage.setItem('instiper_active_student_session', JSON.stringify(updatedRecord));

  await pushStudentUpdateToCloud(updatedRecord);
  return updatedRecord;
};

/**
 * 6. HAPUS DATA PESERTA ANOMALI (PERMANEN CLOUD + TOMBSTONE)
 */
export const deleteStudentAttendance = async (studentId) => {
  if (!studentId) return [];

  addTombstone(studentId);

  const currentList = getLocalAttendances();
  const updatedList = currentList.filter(s => s.id !== studentId);
  saveLocalAttendances(updatedList);

  try {
    const rawSession = localStorage.getItem('instiper_active_student_session');
    if (rawSession) {
      const parsed = JSON.parse(rawSession);
      if (parsed.id === studentId) {
        localStorage.removeItem('instiper_active_student_session');
      }
    }
  } catch (e) {}

  await pushDeleteStudentToCloud(studentId);
  return updatedList;
};

/**
 * 7. SIMPAN SOAL QUIZ SECARA GLOBAL
 */
export const saveQuizQuestions = async (newQuestions) => {
  saveLocalQuizQuestions(newQuestions);
  await pushQuizUpdateToCloud(newQuestions);
  return newQuestions;
};

/**
 * 8. SIMPAN GELOMBANG SECARA GLOBAL
 */
export const updateWavesConfig = async (waves, activeWave) => {
  saveAvailableWaves(waves);
  if (activeWave) saveActiveWave(activeWave);
  await pushWavesUpdateToCloud(waves, activeWave);
  return { waves, activeWave };
};

/**
 * Clear semua data absensi (Kosongkan Database Cloud & Lokal)
 */
export const clearAllAttendances = async () => {
  clearTombstones();
  localStorage.setItem(STORAGE_KEY_MANUAL_CLEAR, 'true');
  saveLocalAttendances([]);
  await pushClearDatabaseToCloud();
  return [];
};

/**
 * Import & Pulihkan data mahasiswa dari file JSON backup (array mahasiswa atau dump localStorage)
 */
export const importBackupJSON = (jsonData) => {
  let records = [];

  if (Array.isArray(jsonData)) {
    records = jsonData;
  } else if (jsonData && typeof jsonData === 'object') {
    if (typeof jsonData[STORAGE_KEY] === 'string') {
      records = JSON.parse(jsonData[STORAGE_KEY]);
    } else if (Array.isArray(jsonData[STORAGE_KEY])) {
      records = jsonData[STORAGE_KEY];
    } else if (Array.isArray(jsonData.attendances)) {
      records = jsonData.attendances;
    } else if (Array.isArray(jsonData.students)) {
      records = jsonData.students;
    }

    // Pulihkan juga status ceklis coass jika ada di dalam backup localStorage
    Object.keys(jsonData).forEach((key) => {
      if (key.startsWith('coass_check_') && typeof jsonData[key] === 'string') {
        try {
          localStorage.setItem(key, jsonData[key]);
        } catch (e) {}
      }
    });
  }

  if (!Array.isArray(records) || records.length === 0) {
    throw new Error("File JSON tidak berisi data mahasiswa yang valid.");
  }

  const validRecords = records.filter(item => item && item.id && (item.nama || item.nim));
  if (validRecords.length === 0) {
    throw new Error("Tidak ada entri mahasiswa yang valid di dalam file backup.");
  }

  // Hapus flag clear manual & bersihkan tombstone untuk ID yang dipulihkan
  localStorage.removeItem(STORAGE_KEY_MANUAL_CLEAR);
  try {
    const tombstones = getTombstones();
    validRecords.forEach(r => tombstones.delete(r.id));
    localStorage.setItem(STORAGE_KEY_TOMBSTONES, JSON.stringify(Array.from(tombstones)));
  } catch (e) {}

  // Gabungkan dengan data yang sudah ada (prioritaskan data backup untuk ID yang sama)
  const existing = getLocalAttendances();
  const mergedMap = new Map();
  existing.forEach(item => mergedMap.set(item.id, item));
  validRecords.forEach(item => mergedMap.set(item.id, item));

  const mergedList = Array.from(mergedMap.values()).sort(
    (a, b) => (b.checkInTimestamp || 0) - (a.checkInTimestamp || 0)
  );

  saveLocalAttendances(mergedList);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('instiper-attendance-updated'));
  }

  return {
    importedCount: validRecords.length,
    totalCount: mergedList.length,
    records: mergedList
  };
};

/**
 * Sinkronisasi Manual Real-Time: Tarik dan sebar ulang data presensi lintas perangkat
 */
export const syncCloudAttendances = async () => {
  const currentLocal = getLocalAttendances();
  const studentMap = new Map();
  currentLocal.forEach(s => studentMap.set(s.id, s));

  // 1. Broadcast request sync ke perangkat / tab lain yang online
  try {
    if (broadcastChannel) {
      broadcastChannel.postMessage({ type: 'REQUEST_ATTENDANCE_SYNC', timestamp: Date.now() });
    }
    await fetch(CLOUD_NTFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'REQUEST_ATTENDANCE_SYNC', timestamp: Date.now() })
    });
  } catch (e) {}

  // 2. Re-push setiap data mahasiswa lokal ke cloud agar peer lain yang baru buka menerima data kita
  for (const s of currentLocal) {
    pushStudentUpdateToCloud(s);
  }

  // 3. Polling cloud topic
  try {
    const res = await fetch(`${CLOUD_NTFY_URL}/json?poll=1&since=all`);
    if (res.ok) {
      const text = await res.text();
      const lines = text.split('\n').filter(l => l.trim().length > 0);
      const tombstones = getTombstones();
      for (const line of lines) {
        try {
          const envelope = JSON.parse(line);
          let payload = null;
          if (envelope.message) {
            try { payload = JSON.parse(envelope.message); } catch (e) {}
          }
          if (payload && payload.type === 'STUDENT_UPDATE' && payload.record && !tombstones.has(payload.record.id)) {
            studentMap.set(payload.record.id, payload.record);
          }
        } catch (e) {}
      }
    }
  } catch (err) {}

  const merged = Array.from(studentMap.values()).sort((a, b) => (b.checkInTimestamp || 0) - (a.checkInTimestamp || 0));
  saveLocalAttendances(merged);
  return merged;
};

/**
 * Export data absensi & logbook ke file CSV / Excel format
 */
export const exportToCSV = (attendances, selectedWave = 'ALL') => {
  if (!attendances || attendances.length === 0) {
    alert("Belum ada data mahasiswa untuk diekspor!");
    return;
  }

  const headers = [
    "No",
    "NIM",
    "Nama Lengkap",
    "Gelombang",
    "Kelompok",
    "Program Studi",
    "Foto Terlampir?",
    "Status Terakhir",
    "Waktu Check-In",
    "Waktu Check-Out",
    "Durasi (Menit)",
    "Nilai Quiz",
    "Rata-Rata Nilai Coass",
    "Pelanggaran Pindah Tab",
    "Diskualifikasi?",
    "Jumlah Stasiun Tercatat",
    "Daftar Stasiun Alat & Fasilitator"
  ];

  const rows = attendances.map((item, index) => {
    const toolsStr = (item.logbook || [])
      .map(t => `${t.namaAlat} (Fasilitator: ${t.fasilitator || t.coass || '-'})`)
      .join(" | ");

    return [
      index + 1,
      `"${item.nim}"`,
      `"${item.nama.replace(/"/g, '""')}"`,
      `"${item.gelombang || 'Gelombang 1'}"`,
      `"${item.kelompok || 'Kelompok 1'}"`,
      `"${item.prodi}"`,
      item.foto ? "YA" : "TIDAK",
      `"${item.status}"`,
      `"${item.checkInTime || '-'}"`,
      `"${item.checkOutTime || '-'}"`,
      item.durationMinutes || 0,
      item.quizScore !== null ? item.quizScore : "-",
      item.objectiveScoreAverage !== null ? item.objectiveScoreAverage : "-",
      item.quizViolations || 0,
      item.quizDisqualified ? "YA (DISKUALIFIKASI)" : "TIDAK",
      item.logbook ? item.logbook.length : 0,
      `"${toolsStr.replace(/"/g, '""')}"`
    ];
  });

  const waveLabel = selectedWave === 'ALL' ? 'Semua_Gelombang' : selectedWave.replace(/[^a-zA-Z0-9]/g, '_');
  const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `Rekap_Presensi_AgriTech_${waveLabel}_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/**
 * Export data absensi & logbook ke file Excel (.xlsx) menggunakan SheetJS
 */
export const exportToExcel = (attendances) => {
  if (!attendances || attendances.length === 0) {
    alert("Belum ada data mahasiswa untuk diekspor!");
    return;
  }

  if (typeof window === 'undefined' || !window.XLSX) {
    alert("Library Excel (SheetJS) belum termuat. Silakan refresh halaman dan coba lagi.");
    return;
  }

  const rows = attendances.map((item, index) => {
    const toolsStr = (item.logbook || [])
      .map(t => `${t.namaAlat} (Fasilitator: ${t.fasilitator || t.coass || '-'})`)
      .join(" | ");

    return {
      "No": index + 1,
      "NIM": item.nim || "-",
      "Nama Lengkap": item.nama || "-",
      "Gelombang": item.gelombang || "Gelombang 1",
      "Kelompok": item.kelompok || "Kelompok 1",
      "Program Studi": item.prodi || "-",
      "Foto Terlampir": item.foto ? "YA" : "TIDAK",
      "Status Terakhir": item.status || "-",
      "Waktu Check-In": item.checkInTime || "-",
      "Waktu Check-Out": item.checkOutTime || "-",
      "Durasi (Menit)": item.durationMinutes || 0,
      "Nilai Quiz": item.quizScore !== null && item.quizScore !== undefined ? item.quizScore : "-",
      "Rata-Rata Nilai Coass": item.objectiveScoreAverage !== null && item.objectiveScoreAverage !== undefined ? item.objectiveScoreAverage : "-",
      "Pelanggaran Pindah Tab": item.quizViolations || 0,
      "Diskualifikasi": item.quizDisqualified ? "YA (DISKUALIFIKASI)" : "TIDAK",
      "Jumlah Stasiun": item.logbook ? item.logbook.length : 0,
      "Daftar Stasiun Alat & Fasilitator": toolsStr || "-"
    };
  });

  const worksheet = window.XLSX.utils.json_to_sheet(rows);

  // Atur lebar kolom otomatis agar rapi
  const headers = Object.keys(rows[0]);
  worksheet["!cols"] = headers.map((key) => {
    const maxLen = rows.reduce((max, row) => {
      const val = row[key] !== null && row[key] !== undefined ? String(row[key]) : "";
      return Math.max(max, val.length);
    }, key.length);
    return { wch: Math.min(Math.max(maxLen + 3, 10), 50) };
  });

  const workbook = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(workbook, worksheet, "Rekap Mahasiswa");
  window.XLSX.writeFile(workbook, "Rekap_Data_Mahasiswa_Agritech.xlsx");
};
