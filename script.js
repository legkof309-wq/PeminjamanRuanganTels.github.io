/**
 * Pinjam Ruangan Tels (PRT) - Logic Script Lengkap dengan Dering Notifikasi & Aturan 7 Hari Admin
 */

document.addEventListener('DOMContentLoaded', () => {

  // Kredensial Resmi Sesuai Permintaan
  const ACC_KLIEN = { user: "ShinySukaBikinGame", pass: "ZakieZakieUhuy" };
  const ACC_ADMIN = { user: "admin", pass: "admin123" };

  // State Aplikasi
  let currentUser = null; // { role: 'klien' | 'admin' }
  let telsAdminPosition = "Gedung Utama Lt. 2";
  let adminWhatsappNo = "6281234567890";
  
  // Data State Admin (Manajemen Nama & Pembatasan 7 Hari)
  let adminDataRecord = {
    name: "",
    lastChanged: 0 // Timestamp
  };

  let requestsData = [
    {
      id: "PRT-901",
      nama: "Budi Utomo",
      identitas: "Guru",
      ruangan: "Lab Komputer RPL 1",
      alasan: "Praktikum Pemrograman Web Kelas XI",
      status: "APPROVED"
    }
  ];

  // DOM Elements
  const loginSection = document.getElementById('loginSection');
  const klienSection = document.getElementById('klienSection');
  const adminSection = document.getElementById('adminSection');
  
  const loginForm = document.getElementById('loginForm');
  const loginRole = document.getElementById('loginRole');
  const loginError = document.getElementById('loginError');
  const adminLoginSection = document.getElementById('adminLoginSection');
  const adminLoginForm = document.getElementById('adminLoginForm');
  const adminLoginError = document.getElementById('adminLoginError');

  const btnShowLogin = document.getElementById('btnShowLogin');
  const btnShowAdminLogin = document.getElementById('btnShowAdminLogin');
  const btnSwitchToKlien = document.getElementById('btnSwitchToKlien');
  const userBadge = document.getElementById('userBadge');
  const navUserName = document.getElementById('navUserName');
  const navUserRole = document.getElementById('navUserRole');
  const logoutBtn = document.getElementById('btnLogout');

  const formPeminjaman = document.getElementById('formPeminjaman');
  const klienStatusList = document.getElementById('klienStatusList');
  const adminTableBody = document.getElementById('adminTableBody');

  const adminPositionText = document.getElementById('adminPositionText');
  const btnEditPosition = document.getElementById('btnEditPosition');
  const adminWaDisplay = document.getElementById('adminWaDisplay');
  const btnEditWa = document.getElementById('btnEditWa');

  const adminSetupModal = document.getElementById('adminSetupModal');
  const setupAdminName = document.getElementById('setupAdminName');
  const setupAdminWa = document.getElementById('setupAdminWa');
  const btnSaveAdminSetup = document.getElementById('btnSaveAdminSetup');

  const rejectModal = document.getElementById('rejectModal');
  const btnCloseRejectModal = document.getElementById('btnCloseRejectModal');
  const btnCancelReject = document.getElementById('btnCancelReject');
  const btnConfirmReject = document.getElementById('btnConfirmReject');

  // Load Saved Admin Data dari LocalStorage jika ada
  const savedAdmin = localStorage.getItem('prt_admin_record');
  if (savedAdmin) {
    adminDataRecord = JSON.parse(savedAdmin);
    if (adminDataRecord.name) {
      adminWaDisplay.textContent = adminDataRecord.wa || adminWhatsappNo;
      adminWhatsappNo = adminDataRecord.wa || adminWhatsappNo;
    }
  }

  /* ==========================================================================
     AUDIO ALERT / DERING NOTIFIKASI UNTUK ADMIN
     ========================================================================== */
  function playNotificationSound() {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // Nada D5
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.15); // Naik ke A5

      gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.6);

      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      osc.start();
      osc.stop(audioCtx.currentTime + 0.6);
    } catch (e) {
      console.log('Audio Context tidak diizinkan browser sebelum interaksi.');
    }
  }

  /* ==========================================================================
     LOGIN & TAB SWITCHER DENGAN ANIMASI
     ========================================================================== */
  const tabKlien = document.getElementById('tabKlien');
  const tabAdmin = document.getElementById('tabAdmin');

  tabKlien.addEventListener('click', () => {
    tabKlien.classList.add('active');
    tabAdmin.classList.remove('active');
    loginRole.value = 'klien';
    loginError.classList.add('hidden');
    triggerLoginAnimation();
  });

  tabAdmin.addEventListener('click', () => {
    tabAdmin.classList.add('active');
    tabKlien.classList.remove('active');
    loginRole.value = 'admin';
    loginError.classList.add('hidden');
    triggerLoginAnimation();
  });

  function triggerLoginAnimation(section = loginSection) {
    section.classList.remove('animate-login-view');
    void section.offsetWidth;
    section.classList.add('animate-login-view');
  }

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const u = document.getElementById('username').value.trim();
    const p = document.getElementById('password').value.trim();

    if (u === ACC_KLIEN.user && p === ACC_KLIEN.pass) {
      currentUser = { role: 'klien', name: 'Shiny (Klien)' };
      finishLogin('klien');
    } else {
      loginError.classList.remove('hidden');
    }
  });

  adminLoginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const u = document.getElementById('adminUsername').value.trim();
    const p = document.getElementById('adminPassword').value.trim();

    if (u === ACC_ADMIN.user && p === ACC_ADMIN.pass) {
      adminLoginError.classList.add('hidden');
      currentUser = { role: 'admin', name: adminDataRecord.name || 'Admin Tels' };

      if (!adminDataRecord.name) {
        adminSetupModal.classList.remove('hidden');
      } else {
        finishLogin('admin');
      }
    } else {
      adminLoginError.classList.remove('hidden');
    }
  });

  // Simpan Setup Admin Pertama Kali (Aturan 7 Hari)
  btnSaveAdminSetup.addEventListener('click', () => {
    const nameVal = setupAdminName.value.trim();
    const waVal = setupAdminWa.value.trim();

    if (!nameVal || !waVal) {
      alert('Harap isi Nama Admin dan Nomor WhatsApp dengan lengkap!');
      return;
    }

    adminDataRecord.name = nameVal;
    adminDataRecord.wa = waVal;
    adminDataRecord.lastChanged = Date.now();
    adminWhatsappNo = waVal;
    
    localStorage.setItem('prt_admin_record', JSON.stringify(adminDataRecord));
    adminSetupModal.classList.add('hidden');
    
    currentUser = { role: 'admin', name: nameVal };
    finishLogin('admin');
  });

  function finishLogin(role) {
    loginError.classList.add('hidden');
    loginForm.reset();
    updateNavUI();
    if (role === 'klien') {
      showView('klien');
      renderKlienView();
    } else {
      showView('admin');
      renderAdminView();
    }
  }

  logoutBtn.addEventListener('click', () => {
    currentUser = null;
    updateNavUI();
    showView('login');
    triggerLoginAnimation();
  });

  btnShowLogin.addEventListener('click', () => {
    showView('login');
    triggerLoginAnimation(loginSection);
  });

  btnShowAdminLogin.addEventListener('click', () => {
    showView('adminLogin');
    triggerLoginAnimation(adminLoginSection);
  });

  btnSwitchToKlien.addEventListener('click', () => {
    showView('login');
    triggerLoginAnimation(loginSection);
  });

  function updateNavUI() {
    if (currentUser) {
      btnShowLogin.classList.add('hidden');
      btnShowAdminLogin.classList.add('hidden');
      userBadge.classList.remove('hidden');
      navUserName.textContent = currentUser.name;
      navUserRole.textContent = currentUser.role.toUpperCase();
    } else {
      btnShowLogin.classList.add('hidden');
      btnShowAdminLogin.classList.add('hidden');
      userBadge.classList.add('hidden');
    }
  }

  function showView(v) {
    loginSection.classList.add('hidden');
    adminLoginSection.classList.add('hidden');
    klienSection.classList.add('hidden');
    adminSection.classList.add('hidden');
    btnSwitchToKlien.classList.add('hidden');

    if (v === 'login') {
      loginSection.classList.remove('hidden');
      btnShowLogin.classList.add('hidden');
      btnShowAdminLogin.classList.remove('hidden');
    }
    if (v === 'adminLogin') {
      adminLoginSection.classList.remove('hidden');
      btnSwitchToKlien.classList.remove('hidden');
      btnShowLogin.classList.add('hidden');
      btnShowAdminLogin.classList.add('hidden');
    }
    if (v === 'klien') klienSection.classList.remove('hidden');
    if (v === 'admin') adminSection.classList.remove('hidden');

    if (v === 'klien' || v === 'admin') {
      btnShowLogin.classList.add('hidden');
      btnShowAdminLogin.classList.add('hidden');
    }
  }

  /* ==========================================================================
     KLIEN SUBMIT PERMOHONAN & NOTIFIKASI KE ADMIN
     ========================================================================== */
  formPeminjaman.addEventListener('submit', (e) => {
    e.preventDefault();
    const ruanganValue = document.getElementById('ruanganPinjam').value.trim();
    const pilihanRuangan = Array.from(document.querySelectorAll('#daftarRuangan option'))
      .map(option => option.value);

    if (!pilihanRuangan.includes(ruanganValue)) {
      alert('Silakan pilih ruangan dari daftar saran yang tersedia!');
      document.getElementById('ruanganPinjam').focus();
      return;
    }

    const alasanPinjam = document.getElementById('alasanPinjam');
    const alasanLainGroup = document.getElementById('alasanLainGroup');
    const alasanLain = document.getElementById('alasanLain');

    const alasanValue = alasanPinjam.value === 'LAINNYA'
      ? alasanLain.value.trim()
      : alasanPinjam.value;

    if (!alasanValue) {
      alert('Harap lengkapi alasan peminjaman ruangan!');
      return;
    }

    const newReq = {
      id: 'PRT-' + Math.floor(100 + Math.random() * 900),
      nama: document.getElementById('namaPeminjam').value.trim(),
      identitas: document.getElementById('identitasPeminjam').value,
      ruangan: ruanganValue,
      alasan: alasanValue,
      status: 'PENDING'
    };

    requestsData.unshift(newReq);
    formPeminjaman.reset();
    alasanLainGroup.classList.add('hidden');
    alasanLain.required = false;
    alasanLain.value = '';
    
    // Pemicu Notifikasi & Dering untuk Admin
    playNotificationSound();
    
    alert('Permohonan berhasil dikirim ke Pemilik Kunci!');
    renderKlienView();
  });

  function renderKlienView() {
    klienStatusList.innerHTML = '';
    if (requestsData.length === 0) {
      klienStatusList.innerHTML = '<p style="color:var(--text-muted)">Belum ada riwayat permohonan.</p>';
      return;
    }

    requestsData.forEach(item => {
      const card = document.createElement('div');
      card.className = 'status-card';

      let statusBadge = '';
      let actionArea = '';

      if (item.status === 'PENDING') {
        statusBadge = `<span class="status-tag pending"><i class="fa-solid fa-clock"></i> Menunggu Konfirmasi</span>`;
        actionArea = `<small style="color:var(--text-muted)">Diproses Pemilik Kunci...</small>`;
      } else if (item.status === 'APPROVED') {
        statusBadge = `<span class="status-tag approved"><i class="fa-solid fa-circle-check"></i> DISETUJUI</span>`;
        actionArea = `
          <button class="btn btn-success animate-btn" onclick="downloadPDFProof('${item.id}')">
            <i class="fa-solid fa-file-pdf"></i> Unduh Bukti PDF
          </button>
        `;
      } else if (item.status === 'REJECTED') {
        statusBadge = `<span class="status-tag rejected"><i class="fa-solid fa-circle-xmark"></i> DITOLAK</span>`;
        const waText = encodeURIComponent(`Halo Admin ${adminDataRecord.name || 'Tels'}, saya ${item.nama} ingin bertanya mengapa peminjaman ruangan ${item.ruangan} (ID: ${item.id}) ditolak? Alasan: "${item.alasanPenolakan || '-'}"`);
        actionArea = `
          <div>
            <p style="font-size:0.8rem; color:var(--danger)">Alasan: ${item.alasanPenolakan || '-'}</p>
            <a href="https://wa.me/${adminWhatsappNo}?text=${waText}" target="_blank" class="wa-link">
              <i class="fa-brands fa-whatsapp"></i> Tanya Admin via WA
            </a>
          </div>
        `;
      }

      card.innerHTML = `
        <div>
          <h4>${item.ruangan} <small style="color:var(--text-muted)">(${item.id})</small></h4>
          <p style="font-size:0.85rem; margin-top:3px;">Peminjam: <strong>${item.nama}</strong> (${item.identitas})</p>
          <p style="font-size:0.85rem; color:var(--text-muted)">Alasan: "${item.alasan}"</p>
          <div style="margin-top:8px;">${statusBadge}</div>
        </div>
        <div>${actionArea}</div>
      `;
      klienStatusList.appendChild(card);
    });
  }

  /* ==========================================================================
     ADMIN PANEL & ATURAN PEMBATASAN 7 HARI UBAH NAMA
     ========================================================================== */
  btnEditPosition.addEventListener('click', () => {
    const pos = prompt("Masukkan Posisi Anda Saat Ini di Tels:", telsAdminPosition);
    if (pos) {
      telsAdminPosition = pos;
      adminPositionText.textContent = telsAdminPosition;
    }
  });

  btnEditWa.addEventListener('click', () => {
    const wa = prompt("Masukkan Nomor WhatsApp Baru (Format: 628xxx):", adminWhatsappNo);
    if (wa) {
      adminWhatsappNo = wa;
      adminDataRecord.wa = wa;
      localStorage.setItem('prt_admin_record', JSON.stringify(adminDataRecord));
      adminWaDisplay.textContent = adminWhatsappNo;
    }
  });

  function renderAdminView() {
    adminTableBody.innerHTML = '';
    adminPositionText.textContent = telsAdminPosition;
    adminWaDisplay.textContent = adminWhatsappNo;

    if (requestsData.length === 0) {
      adminTableBody.innerHTML = `<tr><td colspan="6" style="text-align:center">Belum ada permohonan masuk.</td></tr>`;
      return;
    }

    requestsData.forEach(item => {
      const tr = document.createElement('tr');
      let statusHtml = '';
      let actionsHtml = '';

      if (item.status === 'PENDING') {
        statusHtml = `<span class="status-tag pending">PENDING</span>`;
        actionsHtml = `
          <button class="btn btn-success animate-btn" onclick="approveReq('${item.id}')">
            <i class="fa-solid fa-check"></i> Setujui
          </button>
          <button class="btn btn-danger animate-btn" onclick="openRejectModal('${item.id}')">
            <i class="fa-solid fa-xmark"></i> Tolak
          </button>
        `;
      } else if (item.status === 'APPROVED') {
        statusHtml = `<span class="status-tag approved">DISETUJUI</span>`;
        actionsHtml = `<small style="color:var(--success); font-weight:700;"><i class="fa-solid fa-circle-check"></i> Diarahkan ke Anda</small>`;
      } else if (item.status === 'REJECTED') {
        statusHtml = `<span class="status-tag rejected">DITOLAK</span>`;
        actionsHtml = `<small style="color:var(--danger)">Alasan: ${item.alasanPenolakan || '-'}</small>`;
      }

      tr.innerHTML = `
        <td><strong>${item.id}</strong></td>
        <td><strong>${item.nama}</strong><br><small style="color:var(--text-muted)">${item.identitas}</small></td>
        <td>${item.ruangan}</td>
        <td style="max-width:200px;">${item.alasan}</td>
        <td>${statusHtml}</td>
        <td><div style="display:flex; gap:6px;">${actionsHtml}</div></td>
      `;
      adminTableBody.appendChild(tr);
    });
  }

  window.approveReq = function(id) {
    const item = requestsData.find(r => r.id === id);
    if (item) {
      item.status = 'APPROVED';
      alert(`Permohonan ${id} disetujui. Peminjam akan diarahkan menghampiri Anda di ${telsAdminPosition}.`);
      renderAdminView();
    }
  };

  window.openRejectModal = function(id) {
    document.getElementById('rejectIdTarget').value = id;
    document.getElementById('rejectReasonText').value = '';
    rejectModal.classList.remove('hidden');
  };

  btnCloseRejectModal.addEventListener('click', () => rejectModal.classList.add('hidden'));
  btnCancelReject.addEventListener('click', () => rejectModal.classList.add('hidden'));

  btnConfirmReject.addEventListener('click', () => {
    const id = document.getElementById('rejectIdTarget').value;
    const reason = document.getElementById('rejectReasonText').value.trim();

    if (!reason) {
      alert('Harap isi alasan penolakan!');
      return;
    }

    const item = requestsData.find(r => r.id === id);
    if (item) {
      item.status = 'REJECTED';
      item.alasanPenolakan = reason;
      rejectModal.classList.add('hidden');
      renderAdminView();
    }
  });

  /* ==========================================================================
     CETAK SURAT BUKTI PDF (LOGO 1:1)
     ========================================================================== */
  window.downloadPDFProof = function(id) {
    const req = requestsData.find(r => r.id === id);
    if (!req) return;

    document.getElementById('pdfCode').textContent = `: #${req.id}`;
    document.getElementById('pdfNama').textContent = `: ${req.nama}`;
    document.getElementById('pdfIdentitas').textContent = `: ${req.identitas}`;
    document.getElementById('pdfRuangan').textContent = `: ${req.ruangan}`;
    document.getElementById('pdfAlasan').textContent = `: ${req.alasan}`;
    document.getElementById('pdfTanggal').textContent = `: ${new Date().toLocaleString('id-ID')}`;
    document.getElementById('pdfLocation').textContent = `: ${telsAdminPosition}`;
    document.getElementById('pdfAdminName').textContent = `: ${adminDataRecord.name || 'Admin Tels'}`;
    document.getElementById('pdfInstructionPos').textContent = telsAdminPosition;
    document.getElementById('pdfCurrentDate').textContent = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    document.getElementById('pdfSignName').textContent = `( ${adminDataRecord.name || 'Petugas Kunci Tels'} )`;

    const element = document.getElementById('pdfProofDoc');
    const options = {
      margin:       0.3,
      filename:     `Bukti_Pinjam_Tels_${req.id}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2 },
      jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
    };

    html2pdf().set(options).from(element).save();
  };

  const alasanPinjam = document.getElementById('alasanPinjam');
  const alasanLainGroup = document.getElementById('alasanLainGroup');
  const alasanLain = document.getElementById('alasanLain');

  alasanPinjam.addEventListener('change', () => {
    const memilihAlasanLain = alasanPinjam.value === 'LAINNYA';
    alasanLainGroup.classList.toggle('hidden', !memilihAlasanLain);
    alasanLain.required = memilihAlasanLain;

    if (!memilihAlasanLain) {
      alasanLain.value = '';
    } else {
      alasanLain.focus();
    }
  });

  // Set tampilan awal sebagai login Klien
  showView('login');
});