// =====================================================================
// KONSTANTA & DATA MASTER SISTEM PRESENSI AGRITECH INSTIPER YOGYAKARTA
// =====================================================================

export const EVENT_DETAILS = {
  name: "Agricultural Engineering Open Technology Innovation",
  institution: "Institut Pertanian STIPER (INSTIPER) Yogyakarta",
  faculty: "Fakultas Teknologi Pertanian (FTP)",
  location: "Laboratorium & Lapangan Praktikum Teknik Pertanian INSTIPER",
  year: "2026",
  theme: "Smart Farming & Sustainable AgriTech for Future Agriculture"
};

// 1. Daftar Program Studi Resmi D1 & D2 AKPY STIPER Yogyakarta
export const STUDY_PROGRAMS = [
  "Pembibitan Kelapa Sawit (D1 AKPY)",
  "Pemeliharaan Kelapa Sawit (D1 AKPY)",
  "Pembibitan Tebu (D1 AKPY)",
  "Budi Daya Kelapa Sawit (D2 AKPY)",
  "Teknik Pengolahan Kelapa Sawit (D2 AKPY STIPER)"
];

// 2. Daftar Gelombang / Sesi Praktikum Tetap (Hanya 2 Gelombang)
export const DEFAULT_WAVES = [
  "Gelombang 1 (07.30 – 09.30 WIB)",
  "Gelombang 2 (09.30 – 11.30 WIB)"
];

// 3. Kelompok Praktikum & Kapasitas Kuota (Maks 11 orang/kelompok, 66/gelombang)
export const PRACTICUM_GROUPS = [
  "Kelompok 1",
  "Kelompok 2",
  "Kelompok 3",
  "Kelompok 4",
  "Kelompok 5",
  "Kelompok 6"
];

export const GROUP_MAX_CAPACITY = 11;
export const TOTAL_WAVE_CAPACITY = 66; // 6 kelompok x 11 orang

// 4. Stasiun Rotasi Praktikum (6 Stasiun A s.d. F)
export const ROTATION_STATIONS = [
  {
    code: "A",
    id: "stasiun-a",
    name: "Stasiun A: Traktor Otonom",
    shortName: "Traktor Otonom",
    desc: "Mekanisasi pengolahan lahan cerdas dengan sistem navigasi GNSS RTK dan traktor tanpa awak.",
    icon: "Tractor",
    defaultCoass: "Coass Traktor Otonom"
  },
  {
    code: "B",
    id: "stasiun-b",
    name: "Stasiun B: Transporter",
    shortName: "Transporter",
    desc: "Sistem pengangkutan Tandan Buah Segar (TBS) mekanis lapangan berlumpur & berbukit.",
    icon: "Truck",
    defaultCoass: "Coass Transporter"
  },
  {
    code: "C",
    id: "stasiun-c",
    name: "Stasiun C: Fertilizer Spreader",
    shortName: "Fertilizer Spreader",
    desc: "Aplikasi pemupukan presisi terukur berbasis sensor sebaran butiran pupuk perkebunan.",
    icon: "Disc",
    defaultCoass: "Coass Fertilizer Spreader"
  },
  {
    code: "D",
    id: "stasiun-d",
    name: "Stasiun D: Crane Grabber",
    shortName: "Crane Grabber",
    desc: "Mekanisme pemuatan buah sawit ke bin/dump truck dengan cakar hidrolik crane cepat.",
    icon: "Wrench",
    defaultCoass: "Coass Crane Grabber"
  },
  {
    code: "E",
    id: "stasiun-e",
    name: "Stasiun E: Drone Spraying",
    shortName: "Drone Spraying",
    desc: "Penyemprotan ultra-low volume via UAV drone cerdas untuk proteksi tanaman kelapa sawit.",
    icon: "Plane",
    defaultCoass: "Coass Drone Spraying"
  },
  {
    code: "F",
    id: "stasiun-f",
    name: "Stasiun F: Solo Sprayer Elektrik",
    shortName: "Solo Sprayer Elektrik",
    desc: "Alat semprot elektrik ergonomis dengan tekanan konstan dan nozel droplet terkontrol.",
    icon: "Zap",
    defaultCoass: "Coass Solo Sprayer Elektrik"
  }
];

// Helper: Ekstrak nomor kelompok dari string (misal "Kelompok 3" -> 3)
export const parseGroupNumber = (groupString) => {
  if (!groupString) return 1;
  const match = groupString.match(/\d+/);
  return match ? parseInt(match[0], 10) : 1;
};

// Helper: Hitung Stasiun aktif suatu Kelompok (1..6) pada Putaran ke-R (1..6)
// Formula Searah Jarum Jam:
// Kelompok 1: A -> B -> C -> D -> E -> F
// Kelompok 2: B -> C -> D -> E -> F -> A
// Kelompok 6: F -> A -> B -> C -> D -> E
export const getStationForGroup = (groupNumber, roundNumber) => {
  const g = Math.max(1, Math.min(6, groupNumber || 1));
  const r = Math.max(1, Math.min(6, roundNumber || 1));
  const stationIndex = ((g - 1) + (r - 1)) % 6;
  return ROTATION_STATIONS[stationIndex];
};

// Helper: Hitung Kelompok mana yang hadir di Stasiun tertentu (A..F) pada Putaran ke-R (1..6)
export const getGroupForStation = (stationCode, roundNumber) => {
  const codeIndex = ROTATION_STATIONS.findIndex(s => s.code.toUpperCase() === (stationCode || 'A').toUpperCase());
  const s = codeIndex >= 0 ? codeIndex : 0;
  const r = Math.max(1, Math.min(6, roundNumber || 1));
  const groupIndex = ((s - (r - 1) + 6) % 6) + 1;
  return `Kelompok ${groupIndex}`;
};

// Helper: Dapatkan urutan rotasi 6 stasiun lengkap untuk suatu kelompok (1..6)
export const getRotationScheduleForGroup = (groupNumber) => {
  const g = Math.max(1, Math.min(6, groupNumber || 1));
  const rounds = [];
  for (let r = 1; r <= 6; r++) {
    const station = getStationForGroup(g, r);
    rounds.push({
      round: r,
      durationMinutes: 20,
      station
    });
  }
  return rounds;
};

// Helper: Dapatkan urutan kelompok yang akan datang ke suatu stasiun dari Putaran 1 s.d. 6
export const getStationScheduleForCoass = (stationCode) => {
  const rounds = [];
  for (let r = 1; r <= 6; r++) {
    const groupName = getGroupForStation(stationCode, r);
    rounds.push({
      round: r,
      durationMinutes: 20,
      group: groupName
    });
  }
  return rounds;
};

// Bank Soal Quiz Evaluasi Akhir Seputar Teknologi & Pengolahan Kelapa Sawit / AgriTech
export const DEFAULT_QUIZ_QUESTIONS = [
  {
    id: "q1",
    question: "Apa keunggulan utama penggunaan Drone Sprayer (misal DJI Agras) dibandingkan metode penyemprotan konvensional knapsack di perkebunan kelapa sawit?",
    options: [
      "Menghemat waktu aplikasi hingga 40-60x lipat dan meminimalisir risiko paparan pestisida pada operator",
      "Membutuhkan volume air 10x lebih banyak per hektar",
      "Hanya dapat digunakan pada malam hari",
      "Tidak membutuhkan kalibrasi droplet dan nozel"
    ],
    correctAnswer: 0,
    explanation: "Drone Sprayer mampu menghemat air secara signifikan (ultra-low volume), mempercepat cakupan hektaran di perkebunan, dan menjauhkan operator dari paparan langsung bahan kimia."
  },
  {
    id: "q2",
    question: "Pada traktor roda 4 di perkebunan, fungsi utama dari implement 'Disc Plow' (bajak piringan) pada pengolahan lahan adalah:",
    options: [
      "Memotong rumput permukaan tanpa merusak tanah",
      "Memotong, mengangkat, dan membalik lapisan tanah olah primer",
      "Menghaluskan butiran tanah menjadi debu halus",
      "Menyebarkan pupuk secara otomatis"
    ],
    correctAnswer: 1,
    explanation: "Bajak piringan bekerja memotong dan membalik tanah bagian dalam pada tahap pengolahan tanah pertama (primary tillage)."
  },
  {
    id: "q3",
    question: "Pada stasiun perebusan (Sterilizer) di pabrik kelapa sawit (PKS), tujuan utama proses sterilisasi Tandan Buah Segar (TBS) adalah:",
    options: [
      "Menghentikan aktivitas enzim lipase agar asam lemak bebas (ALB) tidak naik dan mempermudah pelepasan brondolan dari janjang",
      "Mengeringkan cangkang kelapa sawit agar cepat terbakar",
      "Memisahkan kernel dan daging buah secara instan",
      "Mengurangi kadar air pada minyak mentah murni"
    ],
    correctAnswer: 0,
    explanation: "Sterilisasi TBS pada suhu ~130°C dan tekanan uap 3 bar berfungsi menonaktifkan enzim lipase penyebab ALB tinggi serta melunakkan daging buah dan memudahkan pelepasan buah dari tandan."
  },
  {
    id: "q4",
    question: "Parameter fisika apa yang diukur oleh sensor TDR (Time-Domain Reflectometry) untuk menentukan kadar air tanah dalam sistem smart farming perkebunan?",
    options: [
      "Tingkat keasaman cairan (pH)",
      "Konstanta dielektrik medium tanah",
      "Warna partikel tanah secara optik",
      "Tegangan permukaan air murni"
    ],
    correctAnswer: 1,
    explanation: "Sensor TDR mengukur konstanta dielektrik tanah, di mana konstanta dielektrik air (~80) jauh lebih tinggi dibanding udara (~1) dan partikel padat tanah (~3-5)."
  },
  {
    id: "q5",
    question: "Pada stasiun pengempaan (Pressing Station) di pabrik kelapa sawit, alat apa yang digunakan untuk mengekstrak minyak kasar dari digesti buah sawit?",
    options: [
      "Screw Press (Kempa Ulir)",
      "Vibrating Screen",
      "Clarifier Tank",
      "Nut Polishing Drum"
    ],
    correctAnswer: 0,
    explanation: "Screw Press (kempa ulir ganda) bekerja memeras massa adukan buah dari digester untuk memisahkan minyak kasar (Crude Palm Oil) dari ampas serat dan biji (fiber & nut)."
  },
  {
    id: "q6",
    question: "Prinsip utama dari 'Precision Agriculture' (Pertanian Presisi) pada mekanisasi modern adalah:",
    options: [
      "Mengaplikasikan input pupuk/air/pestisida dengan dosis tepat pada lokasi yang tepat dan waktu yang tepat berbasis data lapangan",
      "Memberikan input pupuk dan herbisida sama rata di seluruh luasan kebun tanpa melihat kondisi tanah",
      "Menyerahkan seluruh operasional kebun tanpa pengawasan asisten praktikum",
      "Menghilangkan seluruh penggunaan traktor dan alat berat di perkebunan"
    ],
    correctAnswer: 0,
    explanation: "Pertanian presisi mengintegrasikan sensor, GPS, dan aktuator untuk mengoptimalkan efisiensi input sumber daya dan memaksimalkan hasil perkebunan secara ramah lingkungan."
  }
];

// Passcode Akses Khusus Portal Coass / Fasilitator Lapangan
export const DEFAULT_COASS_PASSCODE = "coass2026";

// Daftar Akun Admin / Asisten Default
export const DEFAULT_ADMINS = [
  {
    id: "admin-1",
    name: "Koordinator Asisten Praktikum",
    role: "Koordinator Lab",
    passcode: "instiper2026"
  },
  {
    id: "admin-2",
    name: "Dosen Pengampu Praktikum",
    role: "Dosen Pengampu",
    passcode: "instiper2026"
  },
  {
    id: "admin-3",
    name: "Asisten Lab Smart AgriTech",
    role: "Asisten Lab",
    passcode: "instiper2026"
  }
];

// Helper Generator Audio Sintesis Menggunakan Web Audio API (Bebas dependensi file audio eksternal)
export const playNotificationSound = (type = 'chime') => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();

    if (type === 'alarm' || type === 'warning') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.3);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.3);
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.6);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.7);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.7);
    } else if (type === 'chime') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.12); // E5
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.24); // G5
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } else if (type === 'tick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1000, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } else if (type === 'spin') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.06);
    }
  } catch (e) {
    // Audio autoplay blocked by browser policy until user interaction
  }
};
