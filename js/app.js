const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
let token = sessionStore('get'), user = null, logo = '', timer;

const WARNA = {utama:['Utama','#0B3266'],aksen:['Aksen','#FFC629'],latar:['Latar','#F3F7FD'],kartu:['Kartu','#FFFFFF'],teks:['Teks','#14213D'],sidebar:['Sidebar','#0B3266']};
const KOP = {judul_absen:'Judul cetakan presensi',judul_nilai:'Judul cetakan nilai',kop_baris3:'Baris ke-3 KOP',nama_sekolah:'Nama sekolah',alamat:'Alamat',tempat:'Tempat tanda tangan',kepala:'Kepala sekolah',nip_kepala:'NIP kepala',guru:'Guru PJOK',nip_guru:'NIP guru'};

function sessionStore(mode, v) {
  try {
    if (mode === 'get') return sessionStorage.getItem('t') || '';
    sessionStorage.setItem('t', v);
  } catch (e) {}
  return '';
}
function toast(m) {
  $('#toast').textContent = m; $('#toast').hidden = false;
  clearTimeout(timer); timer = setTimeout(() => $('#toast').hidden = true, 3500);
}
function api(aksi, data, btn) {
  if (btn) btn.disabled = true;
  return fetch(GAS_URL, {
    method: 'POST',
    headers: {'Content-Type': 'text/plain;charset=utf-8'}, // wajib agar bebas CORS
    body: JSON.stringify({aksi: aksi, token: token, data: data || {}})
  }).then(r => r.json())
    .catch(() => ({ok: false, message: 'Server tidak terjangkau. Cek internet dan GAS_URL di js/config.js.'}))
    .then(r => {
      if (btn) btn.disabled = false;
      if (r.ok) return r.data;
      toast(r.message);
      if (r.message.indexOf('Sesi') === 0) keluar();
      throw new Error(r.message);
    });
}
function warnai(s) { Object.keys(WARNA).forEach(k => document.documentElement.style.setProperty('--' + k, s[k])); }
function identitas(s) {
  warnai(s);
  $$('[data-nama]').forEach(e => e.textContent = s.nama_app);
  $('[data-sekolah]').textContent = s.nama_sekolah;
  const img = $('[data-logo]');
  img.hidden = !s.logo_id;
  if (s.logo_id) img.src = 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(s.logo_id) + '&sz=w200';
}
function layar(id) {
  ['publik','login','app'].forEach(x => $('#' + x).hidden = x !== id);
  $('#btnMasuk').hidden = !!user; $('#btnKeluar').hidden = !user;
}
function halaman(id) {
  $$('section').forEach(s => s.hidden = s.id !== id);
  $$('nav button').forEach(b => b.classList.toggle('aktif', b.dataset.hal === id));
  if (id === 'pengaturan') api('ambilPengaturan').then(isiForm);
}
function masuk(u) {
  user = u; layar('app');
  $('#halo').textContent = 'Halo, ' + u.nama;
  $$('[data-admin]').forEach(e => e.hidden = u.peran !== 'Admin');
  halaman('dashboard');
}
function keluar() { user = null; token = ''; sessionStore('set', ''); layar('publik'); }
function isiForm(s) {
  $('#nama_app').value = s.nama_app;
  Object.keys(WARNA).concat(Object.keys(KOP)).forEach(k => $('#' + k).value = String(s[k]).replace(/^'/, ''));
  kopGambar = ''; $('#fileKop').value = ''; $('#hapusKop').checked = false; $('#thumbKop').hidden = true;
  $('#statusKop').textContent = s.kop_id ? 'KOP sudah terpasang.' : 'Belum ada gambar KOP.';
  logo = ''; $('#fileLogo').value = ''; $('#hapusLogo').checked = false;
  $('#thumb').hidden = !s.logo_id;
  if (s.logo_id) $('#thumb').src = 'https://drive.google.com/thumbnail?id=' + s.logo_id + '&sz=w200';
}
function buatInput(wadah, id, teks, tipe) {
  const l = document.createElement('label'), i = document.createElement('input');
  l.textContent = teks; i.id = id; i.type = tipe; l.appendChild(i); $(wadah).appendChild(l);
  return i;
}
Object.keys(WARNA).forEach(k => buatInput('#warna', k, WARNA[k][0], 'color').oninput =
  e => document.documentElement.style.setProperty('--' + k, e.target.value));
Object.keys(KOP).forEach(k => buatInput('#kop', k, KOP[k], 'text'));

$('#fileLogo').onchange = e => { // perkecil logo menjadi maks. 256 px
  const f = e.target.files[0];
  if (!f) return;
  const img = new Image();
  img.onload = () => {
    const r = Math.min(1, 256 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = img.width * r; c.height = img.height * r;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    logo = c.toDataURL('image/png');
    $('#thumb').src = logo; $('#thumb').hidden = false;
    URL.revokeObjectURL(img.src);
  };
  img.onerror = () => toast('File bukan gambar yang didukung.');
  img.src = URL.createObjectURL(f);
};
let kopGambar = '';
$('#fileKop').onchange = e => {
  const f = e.target.files[0];
  if (!f) return;
  const img = new Image();
  img.onload = () => {
    const r = Math.min(1, 1200 / img.width, 400 / img.height), c = document.createElement('canvas');
    c.width = img.width * r; c.height = img.height * r;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    kopGambar = c.toDataURL('image/png');
    $('#thumbKop').src = kopGambar; $('#thumbKop').hidden = false;
    URL.revokeObjectURL(img.src);
  };
  img.onerror = () => toast('File bukan gambar yang didukung.');
  img.src = URL.createObjectURL(f);
};
$('#btnSimpan').onclick = e => {
  const d = {nama_app: $('#nama_app').value, logo: logo, hapusLogo: $('#hapusLogo').checked, kop: kopGambar, hapusKop: $('#hapusKop').checked};
  Object.keys(WARNA).concat(Object.keys(KOP)).forEach(k => d[k] = $('#' + k).value);
  api('simpanPengaturan', d, e.target).then(s => { identitas(s); toast('Tersimpan.'); halaman('pengaturan'); });
};
$('#btnBawaan').onclick = () => {
  Object.keys(WARNA).forEach(k => { $('#' + k).value = WARNA[k][1]; $('#' + k).oninput({target: $('#' + k)}); });
  toast('Klik Simpan untuk menerapkan.');
};
$('#btnMasuk').onclick = () => layar('login');
$('#btnLogin').onclick = e => api('login', {username: $('#user').value, sandi: $('#pass').value}, e.target)
  .then(r => { token = r.token; sessionStore('set', token); $('#pass').value = ''; masuk(r.user); });
$('#pass').onkeydown = e => { if (e.key === 'Enter') $('#btnLogin').click(); };
$('#btnKeluar').onclick = () => api('logout').finally(keluar);
$('#btnSandi').onclick = e => api('gantiSandi', {lama: $('#lama').value, baru: $('#baru').value}, e.target)
  .then(() => { $('#lama').value = $('#baru').value = ''; toast('Sandi diganti.'); });
$('#btnUser').onclick = e => api('tambahPengguna', {nama: $('#uNama').value, username: $('#uUser').value, sandi: $('#uSandi').value, peran: $('#uPeran').value}, e.target)
  .then(() => { $('#uNama').value = $('#uUser').value = $('#uSandi').value = ''; toast('Pengguna ditambahkan.'); });
$$('nav button').forEach(b => b.onclick = () => halaman(b.dataset.hal));

api('publik').then(identitas);
if (token) api('sesi').then(masuk);
