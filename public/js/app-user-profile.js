/* Neura Clinical Fullscreen Intake Controller */

function getUserProfile() {
  try {
    const raw = localStorage.getItem(USER_PROFILE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function saveUserProfile(profile) {
  try {
    profile.updatedAt = new Date().toISOString();
    localStorage.setItem(USER_PROFILE_STORAGE_KEY, JSON.stringify(profile));
    return true;
  } catch (e) {
    console.error('Failed to save profile:', e);
    return false;
  }
}

function clearUserProfile() {
  try {
    localStorage.removeItem(USER_PROFILE_STORAGE_KEY);
    localStorage.removeItem('neura_profile_draft_v2');
    return true;
  } catch (e) {
    return false;
  }
}

function calculateBMI(weightKg, heightCm) {
  const w = parseFloat(weightKg);
  const h = parseFloat(heightCm);
  if (!w || !h || w <= 0 || h <= 0) return null;
  const hm = h / 100;
  const bmi = +(w / (hm * hm)).toFixed(1);
  let category = 'Normal';
  let pillClass = 'normal';
  if (bmi < 18.5) { category = 'Underweight'; pillClass = 'underweight'; }
  else if (bmi < 25) { category = 'Normal'; pillClass = 'normal'; }
  else if (bmi < 30) { category = 'Overweight'; pillClass = 'overweight'; }
  else { category = 'Obesitas'; pillClass = 'obese'; }
  return { bmi, category, pillClass };
}

const NPF_DEFAULT_DATA = {
  name: '', age: '', gender: '', country: 'Indonesia', ethnicity: 1, educationLevel: 1, educationLabel: 'SMA/SMK',
  height: '', weight: '',
  smoking: 0, alcoholConsumption: 0, physicalActivity: 5, dietQuality: 6, sleepQuality: 7,
  familyHistoryAlzheimers: 0, cardiovascularDisease: 0, diabetes: 0, depression: 0, headInjury: 0, hypertension: 0,
  familyHistory: 'no',
  systolicBP: 120, diastolicBP: 80, bpUnknown: false,
  cholesterolTotal: 200, cholesterolLDL: 100, cholesterolHDL: 50, cholesterolTriglycerides: 150, cholUnknown: false,
  mmse: 25, functionalAssessment: 7, adl: 7, cogUnknown: false,
  memoryComplaints: 0, behavioralProblems: 0, confusion: 0, disorientation: 0,
  personalityChanges: 0, difficultyCompletingTasks: 0, forgetfulness: 0,
  symptoms: [], comorbidities: []
};

let _npfState = {
  step: 1,
  totalSteps: 16,
  data: { ...NPF_DEFAULT_DATA },
  hintOpen: false,
  countryOpen: false,
  launcherId: null
};

function _loadNpfDraft() {
  const saved = getUserProfile();
  if (saved && saved.name) {
    return { ...NPF_DEFAULT_DATA, ...saved };
  }
  try {
    const draftRaw = localStorage.getItem('neura_profile_draft_v2');
    if (draftRaw) return { ...NPF_DEFAULT_DATA, ...JSON.parse(draftRaw) };
  } catch (e) { }
  return { ...NPF_DEFAULT_DATA };
}

function _saveNpfDraft() {
  try {
    localStorage.setItem('neura_profile_draft_v2', JSON.stringify(_npfState.data));
  } catch (e) { }
}

function _countFilledBiomarkers(d) {
  let filled = 0;
  if (d.age) filled++;
  if (d.gender) filled++;
  filled += 2; // ethnicity, educationLevel
  if (d.height && d.weight) filled++;
  filled += 5; // lifestyle
  filled += 6; // medical history
  if (!d.bpUnknown) filled += 2;
  if (!d.cholUnknown) filled += 4;
  if (!d.cogUnknown) filled += 3;
  filled += 7; // cognitive symptoms
  return Math.min(32, filled);
}

const NPF_STEPS_META = [
  { group: 'Data Dasar', title: 'Nama atau panggilan Anda', hint: 'Nama hanya dipakai untuk menyapa Anda dan tidak memengaruhi hasil skrining.' },
  { group: 'Data Dasar', title: 'Usia Anda saat ini', hint: 'Usia adalah salah satu faktor risiko utama yang dinilai model.' },
  { group: 'Data Dasar', title: 'Jenis kelamin biologis', hint: 'Digunakan sebagai parameter biologis pada dataset klinis.' },
  { group: 'Data Dasar', title: 'Negara asal & pendidikan', hint: 'Bersifat opsional untuk kelengkapan profil dan tidak memengaruhi prediksi.' },
  { group: 'Data Fisik', title: 'Tinggi badan Anda', hint: 'Digunakan bersama berat badan untuk menghitung Indeks Massa Tubuh (BMI).' },
  { group: 'Data Fisik', title: 'Berat badan Anda', hint: 'Digunakan untuk menghitung BMI secara otomatis.' },
  { group: 'Gaya Hidup', title: 'Kebiasaan merokok & aktivitas', hint: 'Aktivitas fisik, pola makan, dan tidur memengaruhi kesehatan kognitif.' },
  { group: 'Riwayat Medis', title: 'Riwayat kondisi medis', hint: 'Kondisi seperti hipertensi atau diabetes berkaitan dengan kesehatan pembuluh darah otak.' },
  { group: 'Riwayat Keluarga', title: 'Riwayat Alzheimer di keluarga', hint: 'Riwayat keluarga tingkat pertama dapat meningkatkan risiko.' },
  { group: 'Tanda Vital', title: 'Tekanan darah terakhir', hint: 'Jika belum mengukur baru-baru ini, pilih opsi "Belum pernah cek".' },
  { group: 'Pemeriksaan Lab', title: 'Kadar kolesterol darah', hint: 'Data lab terbaru (mg/dL). Pilih "Belum pernah cek" jika tidak memiliki hasil lab.' },
  { group: 'Skor Kognitif', title: 'Tes ingatan singkat (MMSE & ADL)', hint: 'MMSE (0–30) dan ADL (0–10) biasanya diisi berdasarkan hasil evaluasi klinis.' },
  { group: 'Keluhan Kognitif', title: 'Keluhan memori & perilaku', hint: 'Tandai keluhan yang sering dirasakan dalam 3–6 bulan terakhir.' },
  { group: 'Keluhan Kognitif', title: 'Keluhan utama sehari-hari', hint: 'Pilih minimal satu pilihan yang paling menggambarkan kondisi Anda.' },
  { group: 'Komorbiditas', title: 'Penyakit penyerta lainnya', hint: 'Opsional. Pilih jika ada kondisi penyerta lain.' },
  { group: 'Periksa Data', title: 'Periksa kembali data Anda', hint: 'Pastikan seluruh data sudah sesuai sebelum menghitung skrining risiko.' }
];

function openProfileFullscreenModal(initialStep, launcherId) {
  _npfState.data = _loadNpfDraft();
  _npfState.step = initialStep || (_npfState.data.name ? 16 : 1);
  _npfState.hintOpen = false;
  if (launcherId) _npfState.launcherId = launcherId;

  let overlay = document.getElementById('npf-fullscreen-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'npf-fullscreen-overlay';
    overlay.className = 'npf-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Formulir Data Diri & Klinis Pasien');
    document.body.appendChild(overlay);
  }
  _renderNpfOverlay();
  requestAnimationFrame(() => overlay.classList.add('is-open'));
}

function closeProfileFullscreenModal() {
  const overlay = document.getElementById('npf-fullscreen-overlay');
  if (!overlay) return;
  _saveNpfDraft();
  overlay.classList.remove('is-open');
  overlay.classList.add('is-closing');
  setTimeout(() => {
    overlay.remove();
  }, 280);
}

function _validateNpfStep(step) {
  const d = _npfState.data;
  if (step === 1) return typeof d.name === 'string' && d.name.trim().length >= 2;
  if (step === 2) {
    const a = parseInt(d.age, 10);
    return !isNaN(a) && a >= 0 && a <= 100;
  }
  if (step === 3) return !!d.gender;
  if (step === 5) {
    const h = parseFloat(d.height);
    return !isNaN(h) && h >= 100 && h <= 240;
  }
  if (step === 6) {
    const w = parseFloat(d.weight);
    return !isNaN(w) && w >= 30 && w <= 250;
  }
  if (step === 9) return !!d.familyHistory;
  if (step === 14) return Array.isArray(d.symptoms) && d.symptoms.length > 0;
  return true;
}

function _renderNpfOverlay() {
  const overlay = document.getElementById('npf-fullscreen-overlay');
  if (!overlay) return;
  const s = _npfState.step;
  const total = _npfState.totalSteps;
  const meta = NPF_STEPS_META[s - 1];
  const d = _npfState.data;
  const filledBio = _countFilledBiomarkers(d);
  const isValid = _validateNpfStep(s);

  const segmentsHtml = Array.from({ length: total }, (_, idx) => {
    const num = idx + 1;
    const cls = num === s ? 'is-active' : (num < s ? 'is-done' : '');
    return `<button type="button" class="npf-segment ${cls}" title="Langkah ${num}" onclick="npfGoToStep(${num})"></button>`;
  }).join('');

  overlay.innerHTML = `
    <header class="npf-topbar">
      <div class="npf-brand">
        <div class="npf-brand-mark">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
        </div>
        <span>Neura Clinical</span>
      </div>
      <div class="npf-top-center">
        <div class="npf-top-title">Data Diri &amp; Skrining 32 Biomarker</div>
        <div class="npf-top-sub">${escapeHtml(meta.group)}</div>
      </div>
      <div class="npf-top-actions">
        <button type="button" class="npf-pill-btn" onclick="npfGoToStep(16)">Ringkasan</button>
        <button type="button" class="npf-pill-btn" onclick="closeProfileFullscreenModal()">Tutup (Esc)</button>
      </div>
    </header>

    <div class="npf-progress-strip">
      <div class="npf-segments">${segmentsHtml}</div>
      <div class="npf-progress-meta">
        <span>${s} / ${total}</span>
        <span class="npf-biomarker-pill">${filledBio} dari 32 terisi</span>
      </div>
    </div>

    <main class="npf-body">
      <div class="npf-canvas">
        <div class="npf-step-kicker">
          <span>Pertanyaan ${s}</span>
          ${(s === 1 || s === 4) ? '<span class="npf-tag-muted">Opsional &bull; Tidak mempengaruhi prediksi</span>' : ''}
        </div>
        <h1 class="npf-question">${escapeHtml(meta.title)}</h1>
        <p class="npf-subhint">${escapeHtml(meta.hint)}</p>

        <div id="npf-step-content">${_renderNpfStepContent(s, d)}</div>

        <div class="npf-hint-box">
          <button type="button" class="npf-hint-toggle" onclick="npfToggleHint()">
            <span>Petunjuk &amp; info klinis</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="transform:${_npfState.hintOpen ? 'rotate(180deg)' : 'rotate(0)'}"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          ${_npfState.hintOpen ? `<div class="npf-hint-body">${escapeHtml(_getNpfClinicalHint(s))}</div>` : ''}
        </div>
      </div>
    </main>

    <footer class="npf-footer">
      <div class="npf-footer-inner">
        <span class="npf-draft-status">Draf tersimpan otomatis</span>
        <div class="npf-nav-btns">
          ${s > 1 ? '<button type="button" class="npf-btn-secondary" onclick="npfPrevStep()">Kembali</button>' : ''}
          <button type="button" class="npf-btn-primary" id="npf-next-btn" ${!isValid ? 'disabled' : ''} onclick="npfNextStep()">
            ${s === total ? 'Simpan &amp; Cek Risiko' : (s === total - 1 ? 'Periksa Data' : 'Berikutnya')}
          </button>
        </div>
      </div>
    </footer>
  `;

  setTimeout(() => {
    const inp = overlay.querySelector('.npf-input');
    if (inp) inp.focus();
  }, 60);
}

function _getNpfClinicalHint(step) {
  const hints = {
    1: 'Nama hanya dipakai agar hasil skrining dan dokumen konsultasi lebih personal. Model tidak membaca nama.',
    2: 'Masukkan usia antara 0 sampai 100 tahun. Risiko Alzheimer meningkat seiring bertambahnya usia.',
    4: 'Negara asal dan tingkat pendidikan membantu melengkapi profil pasien dan tidak mengubah skor risiko.',
    10: 'Tekanan darah normal umumnya sekitar 120/80 mmHg. Pilih "Belum pernah cek" jika tidak mengetahui.',
    11: 'Kolesterol total normal < 200 mg/dL, LDL < 130 mg/dL, HDL > 40 mg/dL, Trigliserida < 150 mg/dL.',
    12: 'MMSE (0–30) menilai daya ingat dan orientasi. Skor 24–30 tergolong normal.',
  };
  return hints[step] || 'Isi sesuai kondisi Anda saat ini. Anda selalu dapat kembali untuk mengubah jawaban.';
}

function _renderNpfStepContent(s, d) {
  if (s === 1) {
    return `
      <div class="npf-input-wrap">
        <input type="text" class="npf-input" placeholder="Masukkan nama atau panggilan..." value="${escapeHtml(d.name || '')}"
          oninput="npfSetField('name', this.value)" />
      </div>
      <div class="npf-range-note">Minimal 2 karakter.</div>
    `;
  }
  if (s === 2) {
    return `
      <div style="display:flex;align-items:center;gap:10px;">
        <div class="npf-input-wrap" style="flex:1;">
          <input type="number" min="0" max="100" inputmode="numeric" class="npf-input" id="npf-num-age" placeholder="40" value="${escapeHtml(String(d.age ?? ''))}"
            oninput="npfSetField('age', this.value)" />
          <span class="npf-unit">tahun</span>
        </div>
        <div class="npf-stepper">
          <button type="button" class="npf-step-btn" style="width:48px;height:54px;border-radius:14px;" onclick="npfStepNumber('age', -1, 0, 100, 40)">−</button>
          <button type="button" class="npf-step-btn" style="width:48px;height:54px;border-radius:14px;" onclick="npfStepNumber('age', 1, 0, 100, 40)">+</button>
        </div>
      </div>
      <div class="npf-range-note">Rentang valid: 0 – 100 tahun.</div>
    `;
  }
  if (s === 3) {
    const opts = [['A', 'male', 'Laki-laki'], ['B', 'female', 'Perempuan']];
    return `<div class="npf-options-list">${opts.map(([k, v, lbl]) => `
      <button type="button" class="npf-option-row ${d.gender === v ? 'is-selected' : ''}" onclick="npfSelectOption('gender', '${v}')">
        <span class="npf-option-left"><span class="npf-option-key">${k}</span><span>${lbl}</span></span>
        ${d.gender === v ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>' : ''}
      </button>`).join('')}</div>`;
  }
  if (s === 4) {
    const countries = [['Indonesia', 1], ['Malaysia', 1], ['Singapura', 1], ['Amerika Serikat', 0], ['Inggris', 0], ['Jepang', 1], ['Australia', 0], ['Lainnya', 3]];
    const edus = [['Tidak Sekolah', 0], ['SD', 0], ['SMP', 0], ['SMA/SMK', 1], ['D3', 2], ['S1', 2], ['S2', 3], ['S3', 3]];
    return `
      <div class="npf-field-block" style="margin-bottom:18px;">
        <label class="npf-field-label">Negara Asal</label>
        <div class="npf-select-wrap">
          <button type="button" class="npf-select-trigger ${_npfState.countryOpen ? 'is-open' : ''}" onclick="npfToggleCountry()">
            <span>${escapeHtml(d.country || 'Indonesia')}</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="transform:${_npfState.countryOpen ? 'rotate(180deg)' : 'rotate(0)'}"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          ${_npfState.countryOpen ? `
            <div class="npf-select-menu">
              ${countries.map(([c, e]) => `
                <button type="button" class="npf-select-item ${d.country === c ? 'is-selected' : ''}" onclick="npfSelectCountry('${c}', ${e})">
                  <span>${c}</span>
                  ${d.country === c ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>' : ''}
                </button>`).join('')}
            </div>` : ''}
        </div>
      </div>
      <div class="npf-field-label" style="margin-bottom:8px;">Tingkat Pendidikan</div>
      <div class="npf-options-list" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;">
        ${edus.map(([lbl, val], idx) => `
          <button type="button" class="npf-option-row ${d.educationLabel === lbl ? 'is-selected' : ''}" onclick="npfSelectEducation('${lbl}', ${val})">
            <span class="npf-option-left"><span class="npf-option-key">${idx + 1}</span><span>${lbl}</span></span>
          </button>`).join('')}
      </div>
    `;
  }
  if (s === 5) {
    return `
      <div class="npf-input-wrap">
        <input type="number" min="100" max="240" inputmode="decimal" class="npf-input" placeholder="168" value="${escapeHtml(String(d.height ?? ''))}"
          oninput="npfSetField('height', this.value)" />
        <span class="npf-unit">cm</span>
      </div>
      <div class="npf-range-note">Rentang normal: 100 – 240 cm.</div>
    `;
  }
  if (s === 6) {
    const bmi = calculateBMI(d.weight, d.height);
    return `
      <div class="npf-input-wrap">
        <input type="number" min="30" max="250" inputmode="decimal" class="npf-input" placeholder="65" value="${escapeHtml(String(d.weight ?? ''))}"
          oninput="npfSetField('weight', this.value)" />
        <span class="npf-unit">kg</span>
      </div>
      <div class="npf-range-note">Rentang normal: 30 – 250 kg. ${bmi ? `• Estimasi BMI: <strong>${bmi.bmi} kg/m² (${bmi.category})</strong>` : ''}</div>
    `;
  }
  if (s === 7) {
    return `
      <div style="display:flex;flex-direction:column;gap:20px;">
        <div class="npf-field-block">
          <label class="npf-field-label">Status Merokok</label>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">
            <button type="button" class="npf-option-row ${d.smoking === 0 ? 'is-selected' : ''}" onclick="npfSelectOption('smoking', 0)"><span class="npf-option-left"><span class="npf-option-key">A</span><span>Tidak Merokok</span></span></button>
            <button type="button" class="npf-option-row ${d.smoking === 1 ? 'is-selected' : ''}" onclick="npfSelectOption('smoking', 1)"><span class="npf-option-left"><span class="npf-option-key">B</span><span>Merokok</span></span></button>
          </div>
        </div>
        <div class="npf-field-grid">
          <div class="npf-field-block">
            <label class="npf-field-label">Aktivitas Fisik (jam/minggu)</label>
            <div class="npf-input-wrap"><input type="number" min="0" max="10" class="npf-input" value="${d.physicalActivity}" oninput="npfSetField('physicalActivity', Number(this.value))" /><span class="npf-unit">jam</span></div>
          </div>
          <div class="npf-field-block">
            <label class="npf-field-label">Kualitas Tidur (4–10)</label>
            <div class="npf-input-wrap"><input type="number" min="4" max="10" class="npf-input" value="${d.sleepQuality}" oninput="npfSetField('sleepQuality', Number(this.value))" /><span class="npf-unit">/ 10</span></div>
          </div>
        </div>
      </div>
    `;
  }
  if (s === 8) {
    const items = [
      ['familyHistoryAlzheimers', 'Riwayat Keluarga Alzheimer'],
      ['cardiovascularDisease', 'Penyakit Kardiovaskular'],
      ['diabetes', 'Diabetes'],
      ['depression', 'Depresi'],
      ['headInjury', 'Riwayat Cedera Kepala'],
      ['hypertension', 'Hipertensi'],
    ];
    return `<div class="npf-options-list">${items.map(([k, lbl], i) => {
      const active = d[k] === 1;
      return `
        <button type="button" class="npf-option-row ${active ? 'is-selected' : ''}" onclick="npfToggleBinary('${k}')">
          <span class="npf-option-left"><span class="npf-option-key">${i + 1}</span><span>${lbl}</span></span>
          <span>${active ? 'Ya' : 'Tidak'}</span>
        </button>`;
    }).join('')}</div>`;
  }
  if (s === 9) {
    const opts = [['A', 'yes', 'Ya, ada riwayat keluarga tingkat pertama'], ['B', 'no', 'Tidak ada riwayat diketahui']];
    return `<div class="npf-options-list">${opts.map(([k, v, lbl]) => `
      <button type="button" class="npf-option-row ${d.familyHistory === v ? 'is-selected' : ''}" onclick="npfSelectFamily('${v}')">
        <span class="npf-option-left"><span class="npf-option-key">${k}</span><span>${lbl}</span></span>
      </button>`).join('')}</div>`;
  }
  if (s === 10) {
    return `
      <div class="npf-field-grid">
        <div class="npf-field-block">
          <label class="npf-field-label">Tekanan Sistolik</label>
          <div class="npf-input-wrap"><input type="number" min="90" max="180" class="npf-input" value="${d.systolicBP}" ${d.bpUnknown ? 'disabled' : ''} oninput="npfSetField('systolicBP', Number(this.value))" /><span class="npf-unit">mmHg</span></div>
        </div>
        <div class="npf-field-block">
          <label class="npf-field-label">Tekanan Diastolik</label>
          <div class="npf-input-wrap"><input type="number" min="60" max="120" class="npf-input" value="${d.diastolicBP}" ${d.bpUnknown ? 'disabled' : ''} oninput="npfSetField('diastolicBP', Number(this.value))" /><span class="npf-unit">mmHg</span></div>
        </div>
      </div>
      <button type="button" class="npf-unknown-btn ${d.bpUnknown ? 'is-active' : ''}" onclick="npfToggleUnknown('bpUnknown')">
        <span class="npf-option-key" style="width:22px;height:22px;font-size:11px;">U</span>
        ${d.bpUnknown ? '✓ Menggunakan perkiraan netral (120/80 mmHg)' : 'Saya belum pernah cek tekanan darah'}
      </button>
    `;
  }
  if (s === 11) {
    return `
      <div class="npf-field-grid">
        <div class="npf-field-block"><label class="npf-field-label">Total Kolesterol</label><div class="npf-input-wrap"><input type="number" min="100" max="400" class="npf-input" value="${d.cholesterolTotal}" ${d.cholUnknown ? 'disabled' : ''} oninput="npfSetField('cholesterolTotal', Number(this.value))" /><span class="npf-unit">mg/dL</span></div></div>
        <div class="npf-field-block"><label class="npf-field-label">LDL</label><div class="npf-input-wrap"><input type="number" min="50" max="300" class="npf-input" value="${d.cholesterolLDL}" ${d.cholUnknown ? 'disabled' : ''} oninput="npfSetField('cholesterolLDL', Number(this.value))" /><span class="npf-unit">mg/dL</span></div></div>
        <div class="npf-field-block"><label class="npf-field-label">HDL</label><div class="npf-input-wrap"><input type="number" min="20" max="100" class="npf-input" value="${d.cholesterolHDL}" ${d.cholUnknown ? 'disabled' : ''} oninput="npfSetField('cholesterolHDL', Number(this.value))" /><span class="npf-unit">mg/dL</span></div></div>
        <div class="npf-field-block"><label class="npf-field-label">Trigliserida</label><div class="npf-input-wrap"><input type="number" min="50" max="400" class="npf-input" value="${d.cholesterolTriglycerides}" ${d.cholUnknown ? 'disabled' : ''} oninput="npfSetField('cholesterolTriglycerides', Number(this.value))" /><span class="npf-unit">mg/dL</span></div></div>
      </div>
      <button type="button" class="npf-unknown-btn ${d.cholUnknown ? 'is-active' : ''}" onclick="npfToggleUnknown('cholUnknown')">
        <span class="npf-option-key" style="width:22px;height:22px;font-size:11px;">U</span>
        ${d.cholUnknown ? '✓ Menggunakan perkiraan netral lab' : 'Saya belum punya hasil lab kolesterol'}
      </button>
    `;
  }
  if (s === 12) {
    return `
      <div class="npf-field-grid">
        <div class="npf-field-block"><label class="npf-field-label">Skor MMSE (0–30)</label><div class="npf-input-wrap"><input type="number" min="0" max="30" class="npf-input" value="${d.mmse}" ${d.cogUnknown ? 'disabled' : ''} oninput="npfSetField('mmse', Number(this.value))" /><span class="npf-unit">/ 30</span></div></div>
        <div class="npf-field-block"><label class="npf-field-label">Functional Assessment (0–10)</label><div class="npf-input-wrap"><input type="number" min="0" max="10" class="npf-input" value="${d.functionalAssessment}" ${d.cogUnknown ? 'disabled' : ''} oninput="npfSetField('functionalAssessment', Number(this.value))" /><span class="npf-unit">/ 10</span></div></div>
        <div class="npf-field-block"><label class="npf-field-label">Skor ADL (0–10)</label><div class="npf-input-wrap"><input type="number" min="0" max="10" class="npf-input" value="${d.adl}" ${d.cogUnknown ? 'disabled' : ''} oninput="npfSetField('adl', Number(this.value))" /><span class="npf-unit">/ 10</span></div></div>
      </div>
      <button type="button" class="npf-unknown-btn ${d.cogUnknown ? 'is-active' : ''}" onclick="npfToggleUnknown('cogUnknown')">
        <span class="npf-option-key" style="width:22px;height:22px;font-size:11px;">U</span>
        ${d.cogUnknown ? '✓ Menggunakan perkiraan netral kognitif' : 'Saya belum pernah tes kognitif dokter'}
      </button>
    `;
  }
  if (s === 13) {
    const items = [
      ['memoryComplaints', 'Sering lupa (Keluhan Memori)'],
      ['behavioralProblems', 'Masalah perilaku / emosi'],
      ['confusion', 'Bingung / mudah tersesat'],
      ['disorientation', 'Disorientasi waktu & tempat'],
      ['personalityChanges', 'Perubahan kepribadian drastis'],
      ['difficultyCompletingTasks', 'Sulit menyelesaikan tugas rutin'],
      ['forgetfulness', 'Sering lupa menaruh barang'],
    ];
    return `<div class="npf-options-list">${items.map(([k, lbl], i) => {
      const active = d[k] === 1;
      return `
        <button type="button" class="npf-option-row ${active ? 'is-selected' : ''}" onclick="npfToggleBinary('${k}')">
          <span class="npf-option-left"><span class="npf-option-key">${i + 1}</span><span>${lbl}</span></span>
          <span>${active ? 'Ya' : 'Tidak'}</span>
        </button>`;
    }).join('')}</div>`;
  }
  if (s === 14) {
    const opts = [
      'Sering lupa peristiwa terkini',
      'Sulit fokus & konsentrasi',
      'Sering salah menaruh barang',
      'Disorientasi waktu & tempat',
      'Pencegahan & skrining umum'
    ];
    return `<div class="npf-options-list">${opts.map((lbl, i) => {
      const active = Array.isArray(d.symptoms) && d.symptoms.includes(lbl);
      return `
        <button type="button" class="npf-option-row ${active ? 'is-selected' : ''}" onclick="npfToggleArray('symptoms', '${lbl}')">
          <span class="npf-option-left"><span class="npf-option-key">${String.fromCharCode(65 + i)}</span><span>${lbl}</span></span>
          ${active ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>' : ''}
        </button>`;
    }).join('')}</div>`;
  }
  if (s === 15) {
    const opts = ['Hipertensi', 'Diabetes Mellitus', 'Kolesterol Tinggi', 'Penyakit Jantung', 'Gangguan Tidur / Insomnia', 'Tidak Ada'];
    return `<div class="npf-options-list">${opts.map((lbl, i) => {
      const active = Array.isArray(d.comorbidities) && d.comorbidities.includes(lbl);
      return `
        <button type="button" class="npf-option-row ${active ? 'is-selected' : ''}" onclick="npfToggleArray('comorbidities', '${lbl}')">
          <span class="npf-option-left"><span class="npf-option-key">${i + 1}</span><span>${lbl}</span></span>
          ${active ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>' : ''}
        </button>`;
    }).join('')}</div>`;
  }
  // Step 16: Periksa Data + Peta 32 Biomarker
  const bmi = calculateBMI(d.weight, d.height);
  const clusters = [
    ['Demografi (4)', [!!d.age, !!d.gender, true, true]],
    ['Fisik (1)', [!!(d.height && d.weight)]],
    ['Gaya Hidup (5)', [true, true, true, true, true]],
    ['Riwayat Medis (6)', [true, true, true, true, true, true]],
    ['Vital & Lab (6)', [!d.bpUnknown, !d.bpUnknown, !d.cholUnknown, !d.cholUnknown, !d.cholUnknown, !d.cholUnknown]],
    ['Kognitif & Gejala (10)', [!d.cogUnknown, !d.cogUnknown, !d.cogUnknown, true, true, true, true, true, true, true]],
  ];
  const rows = [
    [1, 'Nama', d.name || '—'],
    [2, 'Usia', d.age ? `${d.age} tahun` : '—'],
    [3, 'Jenis Kelamin', d.gender === 'female' ? 'Perempuan' : (d.gender === 'male' ? 'Laki-laki' : '—')],
    [5, 'Tinggi / Berat / BMI', (d.height && d.weight) ? `${d.height} cm / ${d.weight} kg (${bmi ? bmi.bmi : '—'})` : '—'],
    [10, 'Tekanan Darah', d.bpUnknown ? 'Belum cek (perkiraan netral)' : `${d.systolicBP}/${d.diastolicBP} mmHg`],
    [12, 'Skor MMSE / ADL', d.cogUnknown ? 'Belum tes (perkiraan netral)' : `MMSE ${d.mmse}/30 • ADL ${d.adl}/10`],
  ];
  return `
    <div class="npf-biomarker-map">
      <div style="font-size:14px;font-weight:600;color:var(--text);">Peta 32 Biomarker (${_countFilledBiomarkers(d)} dari 32 terisi)</div>
      <div class="npf-map-clusters">
        ${clusters.map(([cname, dots]) => `
          <div>
            <div class="npf-map-cluster-title">${cname}</div>
            <div class="npf-map-dots">${dots.map(ok => `<span class="npf-dot ${ok ? 'is-filled' : 'is-unknown'}"></span>`).join('')}</div>
          </div>`).join('')}
      </div>
    </div>
    <div class="npf-review-list">
      ${rows.map(([st, lbl, val]) => `
        <div class="npf-review-row">
          <div><div style="font-size:13px;color:var(--text-2);">${lbl}</div><div style="font-size:15px;font-weight:600;color:var(--text);">${escapeHtml(String(val))}</div></div>
          <button type="button" class="npf-review-edit" onclick="npfGoToStep(${st})">Ubah</button>
        </div>`).join('')}
    </div>
  `;
}

window.npfSetField = function (field, val) {
  _npfState.data[field] = val;
  _saveNpfDraft();
  const nextBtn = document.getElementById('npf-next-btn');
  if (nextBtn) nextBtn.disabled = !_validateNpfStep(_npfState.step);
};

window.npfSelectOption = function (field, val) {
  _npfState.data[field] = val;
  _saveNpfDraft();
  _renderNpfOverlay();
};

window.npfSetCountry = function (sel) {
  const opt = sel.options[sel.selectedIndex];
  _npfState.data.country = sel.value;
  _npfState.data.ethnicity = parseInt(opt.getAttribute('data-eth') || '1', 10);
  _saveNpfDraft();
};

window.npfToggleCountry = function () {
  _npfState.countryOpen = !_npfState.countryOpen;
  _renderNpfOverlay();
};

window.npfSelectCountry = function (country, eth) {
  _npfState.data.country = country;
  _npfState.data.ethnicity = eth;
  _npfState.countryOpen = false;
  _saveNpfDraft();
  _renderNpfOverlay();
};

window.npfSelectEducation = function (label, val) {
  _npfState.data.educationLabel = label;
  _npfState.data.educationLevel = val;
  _saveNpfDraft();
  _renderNpfOverlay();
};

window.npfStepNumber = function (field, delta, min, max, fallback) {
  const cur = parseFloat(_npfState.data[field]);
  const base = isNaN(cur) ? fallback : cur;
  const next = Math.min(max, Math.max(min, base + delta));
  _npfState.data[field] = next;
  _saveNpfDraft();
  _renderNpfOverlay();
};

window.npfToggleBinary = function (field) {
  _npfState.data[field] = _npfState.data[field] === 1 ? 0 : 1;
  _saveNpfDraft();
  _renderNpfOverlay();
};

window.npfSelectFamily = function (val) {
  _npfState.data.familyHistory = val;
  _npfState.data.familyHistoryAlzheimers = val === 'yes' ? 1 : 0;
  _saveNpfDraft();
  _renderNpfOverlay();
};

window.npfToggleUnknown = function (field) {
  _npfState.data[field] = !_npfState.data[field];
  _saveNpfDraft();
  _renderNpfOverlay();
};

window.npfToggleArray = function (field, val) {
  if (!Array.isArray(_npfState.data[field])) _npfState.data[field] = [];
  const arr = _npfState.data[field];
  const idx = arr.indexOf(val);
  if (idx > -1) arr.splice(idx, 1);
  else arr.push(val);
  _saveNpfDraft();
  _renderNpfOverlay();
};

window.npfToggleHint = function () {
  _npfState.hintOpen = !_npfState.hintOpen;
  _renderNpfOverlay();
};

window.npfGoToStep = function (step) {
  if (step < 1 || step > _npfState.totalSteps) return;
  _npfState.step = step;
  _npfState.hintOpen = false;
  _renderNpfOverlay();
};

window.npfPrevStep = function () {
  if (_npfState.step > 1) npfGoToStep(_npfState.step - 1);
};

window.npfNextStep = function () {
  if (!_validateNpfStep(_npfState.step)) return;
  if (_npfState.step < _npfState.totalSteps) {
    npfGoToStep(_npfState.step + 1);
  } else {
    _submitNpfProfile();
  }
};

function _submitNpfProfile() {
  const d = _npfState.data;
  const bmiInfo = calculateBMI(d.weight, d.height);
  const profile = {
    ...d,
    name: String(d.name || '').trim(),
    age: parseInt(d.age, 10),
    height: parseFloat(d.height),
    weight: parseFloat(d.weight),
    bmi: bmiInfo ? bmiInfo.bmi : null,
    bmiCategory: bmiInfo ? bmiInfo.category : 'Normal',
  };
  saveUserProfile(profile);
  closeProfileFullscreenModal();

  if (_npfState.launcherId) {
    const el = document.getElementById(_npfState.launcherId);
    if (el) el.outerHTML = renderSavedProfileCard(profile);
  }
  if (typeof showToast === 'function') {
    showToast('Data diri dan profil klinis berhasil disimpan.', 'success');
  }
  startPersonalizedConsultation(profile);
}

function renderProfileSlideCard(formId) {
  setTimeout(() => openProfileFullscreenModal(null, formId), 80);
  return `
    <div class="npf-launcher-card" id="${formId}">
      <div>
        <div style="font-size:15px;font-weight:600;color:var(--text);">Formulir Data Diri &amp; Klinis Pasien</div>
        <div style="font-size:13.5px;color:var(--text-2);margin-top:2px;">Dibuka dalam tampilan layar penuh untuk kenyamanan dan fokus pengisian.</div>
      </div>
      <button type="button" class="npf-btn-primary" onclick="openProfileFullscreenModal(null, '${formId}')">Buka Formulir</button>
    </div>
  `;
}

function syncProfileCardToStorage(formId) {
  _npfState.launcherId = formId;
}

function renderSavedProfileCard(p) {
  if (!p) return '';
  const genderLabel = p.gender === 'female' ? 'Perempuan' : 'Laki-laki';
  return `
    <div class="profile-summary-card">
      <div class="profile-summary-header">
        <div style="display:flex;align-items:center;gap:6px;">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
          <span>Profil Pasien Tersimpan (${escapeHtml(p.name)})</span>
        </div>
        <button type="button" class="profile-edit-btn" onclick="openProfileFullscreenModal(16)">Ubah Data Diri</button>
      </div>
      <div class="profile-summary-tags">
        <span class="profile-summary-tag">${escapeHtml(p.name)}, ${p.age} thn (${genderLabel})</span>
        <span class="profile-summary-tag">TB: ${p.height} cm | BB: ${p.weight} kg</span>
        <span class="profile-summary-tag">BMI: ${p.bmi || '—'} (${escapeHtml(p.bmiCategory || 'Normal')})</span>
      </div>
    </div>
  `;
}

async function startPersonalizedConsultation(profile) {
  if (typeof addTypingIndicator === 'function') addTypingIndicator('neura-auto-predict');
  let predictData = null;
  try {
    const res = await fetch('/api/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: profile, source: 'user_profile' })
    });
    if (res.ok) predictData = await res.json();
  } catch (err) { }
  if (typeof removeTypingIndicator === 'function') removeTypingIndicator('neura-auto-predict');

  if (predictData && !predictData.error) {
    const isPos = !!predictData.is_positive;
    const riskLevel = predictData.risk_level || (isPos ? 'Risiko Tinggi (Positif)' : 'Risiko Rendah (Negatif)');
    const title = isPos ? 'Terindikasi Risiko Alzheimer' : 'Tidak Terindikasi Risiko Alzheimer';
    const desc = isPos
      ? 'Hasil skrining awal menunjukkan beberapa tanda yang perlu diperiksa lebih lanjut oleh dokter spesialis saraf atau geriatri. Ini bukan diagnosis medis.'
      : 'Hasil skrining awal berada dalam batas rendah. Jika Anda tetap merasakan keluhan daya ingat, silakan berkonsultasi dengan dokter.';
    const color = isPos ? 'var(--danger, #C62828)' : 'var(--success, #2E7D32)';
    const html = `
      <p>Terima kasih, <strong>${escapeHtml(profile.name)}</strong>. Data Anda telah selesai diproses.</p>
      <div class="neura-card" style="border:1px solid var(--line);background:var(--surface);border-radius:16px;padding:16px;margin:12px 0;">
        <div style="font-size:16px;font-weight:700;color:${color};margin-bottom:6px;">${title}</div>
        <div style="font-size:14px;font-weight:600;color:var(--text);margin-bottom:8px;">Tingkat Risiko: ${escapeHtml(riskLevel)}</div>
        <p style="margin:0;font-size:14.5px;line-height:1.55;color:var(--text-2);">${desc}</p>
      </div>
    `;
    appendAssistantMessage(html, {
      stream: false,
      suggestions: ['/dokumen', 'Gejala awal Alzheimer', 'Ubah data diri']
    });
  } else {
    appendAssistantMessage(`<p>Profil <strong>${escapeHtml(profile.name)}</strong> telah tersimpan. Ketik <code>/predict</code> untuk menjalankan skrining risiko.</p>`, {
      stream: false,
      suggestions: ['/predict', '/dokumen', 'Ubah data diri']
    });
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', function (e) {
    const overlay = document.getElementById('npf-fullscreen-overlay');
    if (!overlay) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeProfileFullscreenModal();
    } else if (e.key === 'Enter' && document.activeElement?.tagName !== 'SELECT') {
      const inputs = Array.from(overlay.querySelectorAll('.npf-input:not([disabled])'));
      const curIdx = inputs.indexOf(document.activeElement);
      if (curIdx >= 0 && curIdx < inputs.length - 1) {
        e.preventDefault();
        inputs[curIdx + 1].focus();
        inputs[curIdx + 1].select?.();
        return;
      }
      const btn = document.getElementById('npf-next-btn');
      if (btn && !btn.disabled) {
        e.preventDefault();
        btn.click();
      }
    } else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      const el = document.activeElement;
      const isTextInput = el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && el.type !== 'number'));
      const k = e.key.toUpperCase();
      if (!isTextInput && (k === 'U' || e.code === 'KeyU')) {
        const uBtn = overlay.querySelector('.npf-unknown-btn');
        if (uBtn) {
          e.preventDefault();
          e.stopPropagation();
          uBtn.click();
          return;
        }
      }
      if (!isTextInput && /^[A-Z0-9]$/.test(k)) {
        const rows = overlay.querySelectorAll('.npf-option-row');
        for (const r of rows) {
          const badge = r.querySelector('.npf-option-key');
          if (badge && badge.textContent.trim().toUpperCase() === k) {
            e.preventDefault();
            r.click();
            break;
          }
        }
      }
    }
  });
}

window.openProfileFullscreenModal = openProfileFullscreenModal;
window.closeProfileFullscreenModal = closeProfileFullscreenModal;
window.renderProfileSlideCard = renderProfileSlideCard;
window.syncProfileCardToStorage = syncProfileCardToStorage;
window.renderSavedProfileCard = renderSavedProfileCard;
window.startPersonalizedConsultation = startPersonalizedConsultation;
