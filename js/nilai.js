let nilai = [], tglBaru = [];
const thAwal = ganjil ? th : th - 1;
[thAwal, thAwal - 1].forEach(y => ['Ganjil','Genap'].forEach(s => $('#periode').add(new Option(s + ' ' + y + '/' + (y + 1), s + '|' + y + '/' + (y + 1)))));
$('#periode').value = (ganjil ? 'Ganjil' : 'Genap') + '|' + thAwal + '/' + (thAwal + 1);
const periode = () => { const [semester, ta] = $('#periode').value.split('|'); return {semester: semester, ta: ta}; };
const muridNilai = () => siswa.filter(s => s.rombel === $('#rombelNilai').value);

function terimaNilai(r) {
  siswa = r.siswa; nilai = r.nilai;
  const pilih = $('#rombelNilai').value;
  $('#rombelNilai').replaceChildren(...[...new Set(siswa.map(s => s.rombel))].sort().map(x => new Option('Kelas ' + x, x)));
  if (siswa.some(s => s.rombel === pilih)) $('#rombelNilai').value = pilih;
  gambarNilai();
}
const muatNilai = () => api('nilaiData', periode()).then(terimaNilai);
function gambarNilai() {
  const murid = muridNilai(), ids = murid.map(s => s.id);
  const tgl = [...new Set(nilai.filter(n => ids.includes(n.siswa_id)).map(n => n.tanggal).concat(tglBaru))].sort();
  const kepala = el('tr');
  ['Nama'].concat(tgl.map(t => t.slice(8) + '/' + t.slice(5, 7)), ['Jumlah','Rata-rata','Ket']).forEach(x => kepala.append(el('th', x)));
  const baris = murid.map(s => {
    const tr = el('tr'), jml = el('td'), rata = el('td'), ket = el('td');
    const hitung = () => {
      const v = [...tr.querySelectorAll('input')].filter(i => i.value !== '').map(i => +i.value);
      const total = v.reduce((a, b) => a + b, 0), r = v.length ? Math.round(total * 10 / v.length) / 10 : '';
      jml.textContent = v.length ? total : ''; rata.textContent = r;
      ket.textContent = r === '' ? '' : r >= 75 ? 'Tuntas' : 'Belum';
    };
    tr.append(el('td', s.nama));
    tgl.forEach(t => {
      const i = el('input', '', 'skor'), ada = nilai.find(n => n.siswa_id === s.id && n.tanggal === t);
      i.type = 'number'; i.min = 0; i.max = 100; i.value = ada ? ada.skor : '';
      i.dataset.s = s.id; i.dataset.t = t; i.setAttribute('aria-label', 'Nilai ' + s.nama + ' ' + t);
      i.oninput = hitung;
      const td = el('td'); td.append(i); tr.append(td);
    });
    tr.append(jml, rata, ket); hitung();
    return tr;
  });
  $('#tabelNilai').replaceChildren(kepala, ...baris);
}
$('#periode').onchange = () => { tglBaru = []; muatNilai(); };
$('#rombelNilai').onchange = () => { tglBaru = []; gambarNilai(); };
$('#tambahPert').onclick = () => {
  const t = $('#tglNilai').value, p = periode(), y = +t.slice(0, 4), g = +t.slice(5, 7) >= 7;
  if (!t || (g ? 'Ganjil' : 'Genap') !== p.semester || (g ? y : y - 1) !== +p.ta.slice(0, 4)) return toast('Tanggal harus di dalam semester yang dipilih.');
  // simpan dulu isian yang belum tersimpan di layar
  $$('#tabelNilai .skor').forEach(i => {
    nilai = nilai.filter(n => !(n.siswa_id === i.dataset.s && n.tanggal === i.dataset.t));
    if (i.value !== '') nilai.push({siswa_id: i.dataset.s, tanggal: i.dataset.t, skor: i.value});
  });
  tglBaru.push(t); gambarNilai();
};
$('#simpanNilai').onclick = e => {
  const data = [...$$('#tabelNilai .skor')].map(i => ({siswa_id: i.dataset.s, tanggal: i.dataset.t, skor: i.value}));
  api('nilaiSimpan', Object.assign({data: data}, periode()), e.target).then(r => { terimaNilai(r); toast('Nilai tersimpan.'); });
};
if (!$('#hadir_xlsx')) { // buat kartu unduhan bila Index masih versi lama
  const kartu = el('div', '', 'card'), pilih = el('select');
  pilih.id = 'periodeHadir'; pilih.setAttribute('aria-label', 'Semester rekap');
  kartu.append(el('h3', 'Rekap Daftar Hadir'), pilih);
  [['xlsx', 'Unduh Excel'], ['pdf', 'Unduh PDF']].forEach(([f, t]) => {
    const b = el('button', t, 'btn dua'); b.id = 'hadir_' + f; b.style.margin = '8px 8px 0 0'; kartu.append(b);
  });
  $('#hadir').prepend(kartu);
}
$('#periodeHadir').append(...[...$('#periode').options].map(o => new Option(o.text, o.value)));
$('#periodeHadir').value = $('#periode').value;
['nilai','hadir'].forEach(jenis => ['xlsx','pdf'].forEach(format => $((jenis === 'nilai' ? '#unduh_' : '#hadir_') + format).onclick = e => {
  const rombel = $(jenis === 'nilai' ? '#rombelNilai' : '#rombel').value;
  if (!rombel) return toast('Belum ada kelas.');
  const [semester, ta] = $(jenis === 'nilai' ? '#periode' : '#periodeHadir').value.split('|');
  toast('Menyiapkan berkas…');
  api('nilaiRekap', {jenis: jenis, format: format, rombel: rombel, semester: semester, ta: ta, siswaId: jenis === 'nilai' ? $('#siswaRekap').value : ''}, e.target).then(r => {
    const a = el('a');
    a.href = URL.createObjectURL(new Blob([Uint8Array.from(atob(r.b64), c => c.charCodeAt(0))]));
    a.download = r.nama; document.body.append(a); a.click(); a.remove();
  });
}));
$('[data-hal="nilai"]').addEventListener('click', muatNilai);

const infoRekap = el('p'); infoRekap.setAttribute('role', 'status');
$('#periodeHadir').closest('.card').append(infoRekap);
function cekRekap() {
  const rombel = $('#rombel').value;
  if (!rombel) return;
  const [semester, ta] = $('#periodeHadir').value.split('|');
  api('nilaiPertemuan', {rombel: rombel, semester: semester, ta: ta}).then(t => {
    infoRekap.textContent = 'Kelas ' + rombel + ': ' + t.length + ' pertemuan tersimpan' +
      (t.length ? ' (' + t.map(x => x.slice(8) + '/' + x.slice(5, 7)).join(', ') + ')' : '') + '. Satu tanggal = satu pertemuan.';
  });
}
function samakanSemester() {
  const t = $('#tgl').value, y = +t.slice(0, 4), g = +t.slice(5, 7) >= 7;
  if (t) $('#periodeHadir').value = (g ? 'Ganjil' : 'Genap') + '|' + (g ? y + '/' + (y + 1) : (y - 1) + '/' + y);
}
const terimaHadir = terima;
terima = r => { terimaHadir(r); cekRekap(); };
const muatAsal = muatSiswa;
let sedangMuat = 0;
function kunci(x) {
  $('#simpanHadir').disabled = $('#semua').disabled = x;
  $('#daftarHadir').style.opacity = x ? .5 : 1;
  $('#daftarHadir').style.pointerEvents = x ? 'none' : '';
}
muatSiswa = () => { sedangMuat++; kunci(true); return muatAsal().finally(() => { if (!--sedangMuat) kunci(false); }); };
const simpanAsal = $('#simpanHadir').onclick;
$('#simpanHadir').onclick = e => {
  if (!siswa.some(s => s.rombel === $('#rombel').value && hadir[s.id])) return toast('Belum ada kehadiran yang ditandai.');
  samakanSemester(); simpanAsal(e);
};
$('#tgl').addEventListener('change', samakanSemester);
$('#rombel').addEventListener('change', cekRekap);
$('#periodeHadir').addEventListener('change', cekRekap);
samakanSemester();

$('#pengaturan').insertAdjacentHTML('beforeend', `
<div class="card"><h3>Semester</h3>
  <label>Semester aktif (tampil di pojok kanan atas)<select id="semAktif"></select></label><button id="semPakai" class="btn">Pakai semester ini</button>
  <div class="grid" style="margin-top:12px"><label>Semester baru<select id="semJenis"><option>Ganjil</option><option>Genap</option></select></label><label>Tahun ajaran<input id="semTahun" placeholder="2027/2028"></label></div>
  <button id="semTambah" class="btn dua">Tambah semester</button></div>
<div class="card"><h3>Backup dan Restore</h3>
  <label>Cakupan backup<select id="bkSemester"></select></label><button id="bkUnduh" class="btn">Unduh backup</button>
  <label style="margin-top:12px">Pulihkan dari berkas backup (.json)<input id="bkFile" type="file" accept=".json"></label><button id="bkPulih" class="btn dua">Restore</button>
  <p id="bkInfo" role="status">Akun pengguna dan file gambar di Drive tidak ikut dibackup.</p></div>`);
const labelSem = v => v.replace('|', ' ');
function pasangSemester(r) {
  const opsi = () => r.list.map(v => new Option(labelSem(v), v));
  ['#semAktif', '#periode', '#periodeHadir'].forEach(id => { $(id).replaceChildren(...opsi()); $(id).value = r.aktif; });
  $('#bkSemester').replaceChildren(new Option('Semua data', ''), ...opsi());
  chip.textContent = 'Semester ' + labelSem(r.aktif);
  samakanSemester();
}
const layarSem = layar;
layar = id => { layarSem(id); if (id === 'app') api('semesterData').then(pasangSemester); };
$('#semPakai').onclick = e => api('semesterAktif', {semester: $('#semAktif').value}, e.target).then(r => { pasangSemester(r); toast('Semester aktif diganti.'); });
$('#semTambah').onclick = e => api('semesterTambah', {semester: $('#semJenis').value + '|' + $('#semTahun').value.trim()}, e.target)
  .then(r => { pasangSemester(r); $('#semTahun').value = ''; toast('Semester ditambahkan.'); });
$('#bkUnduh').onclick = e => api('backup', {semester: $('#bkSemester').value}, e.target).then(b => {
  const a = el('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(b)], {type: 'application/json'}));
  a.download = 'backup_PJOK_' + (b.semester || 'semua').replace(/[|\/]/g, '-') + '_' + hariIni + '.json';
  document.body.append(a); a.click(); a.remove();
});
let yakinPulih = false;
$('#bkFile').onchange = () => { yakinPulih = false; $('#bkPulih').textContent = 'Restore'; };
$('#bkPulih').onclick = e => {
  const f = $('#bkFile').files[0];
  if (!f) return toast('Pilih berkas backup dulu.');
  if (!yakinPulih) { yakinPulih = true; e.target.textContent = 'Yakin? Data akan ditimpa'; return; }
  f.text().then(t => api('restore', {backup: JSON.parse(t)}, e.target)).then(() => {
    $('#bkInfo').textContent = 'Restore selesai. Muat ulang halaman ini.';
  }).catch(err => $('#bkInfo').textContent = 'Restore gagal: ' + err.message)
    .finally(() => { yakinPulih = false; e.target.textContent = 'Restore'; });
};

// ---- Grafik Dashboard ----
$('#dashboard').insertAdjacentHTML('beforeend', '<div class="duo"><div class="card"><h3>Kehadiran per Kelas (%)</h3><div class="bagan" id="gHadir"></div></div><div class="card"><h3>Rata-rata Nilai per Kelas</h3><div class="bagan emas" id="gNilai"></div></div></div>');
function muatGrafik() {
  api('semesterData').then(r => { const [semester, ta] = r.aktif.split('|'); return api('nilaiGrafik', {semester: semester, ta: ta}); })
    .then(data => [['#gHadir','hadir'],['#gNilai','nilai']].forEach(([id, k]) => $(id).replaceChildren(...data.map(x => {
      const kolom = el('div'), batang = el('i');
      batang.style.height = x[k] * 1.4 + 'px';
      kolom.append(el('small', x[k] || '–'), batang, el('small', 'Kls ' + x.kelas));
      return kolom;
    }))));
}
const layarGrafik = layar;
layar = id => { layarGrafik(id); if (id === 'app') muatGrafik(); };
$('[data-hal="dashboard"]').addEventListener('click', muatGrafik);
// ---- Unduhan nilai per siswa ----
const pilihSiswa = el('select'); pilihSiswa.id = 'siswaRekap';
const labelSiswa = el('label', 'Unduh untuk'); labelSiswa.append(pilihSiswa);
$('#rombelNilai').closest('.card').append(labelSiswa);
const gambarNilaiAsal = gambarNilai;
gambarNilai = () => {
  gambarNilaiAsal();
  const v = pilihSiswa.value;
  pilihSiswa.replaceChildren(new Option('Seluruh kelas', ''), ...muridNilai().map(s => new Option(s.nama, s.id)));
  if (muridNilai().some(s => s.id === v)) pilihSiswa.value = v;
};
['xlsx','pdf'].forEach(format => $('#unduh_' + format).onclick = e => {
  const rombel = $('#rombelNilai').value;
  if (!rombel) return toast('Belum ada kelas.');
  toast('Menyiapkan berkas…');
  api('nilaiRekap', Object.assign({jenis: 'nilai', format: format, rombel: rombel, siswaId: pilihSiswa.value}, periode()), e.target).then(r => {
    const a = el('a');
    a.href = URL.createObjectURL(new Blob([Uint8Array.from(atob(r.b64), c => c.charCodeAt(0))]));
    a.download = (pilihSiswa.value ? pilihSiswa.selectedOptions[0].text + '_' : '') + r.nama;
    document.body.append(a); a.click(); a.remove();
  });
});
// ---- Kartu kelas Beranda ----
const kartuKelas = el('div', '', 'kelasGrid');
['Gerak dasar & kebugaran','Senam & kesehatan','Permainan bola & irama','Atletik & pencak silat','Bola & renang','Kebugaran & praktik'].forEach((teks, n) => {
  const b = el('button', '', 'kartuKelas k' + (n + 1));
  b.append(el('i', String(n + 1)), el('b', 'Kelas ' + (n + 1)), el('small', teks));
  b.onclick = () => { kelas = String(n + 1); $('#baca').replaceChildren(); tampilPublik(); $('#pills').scrollIntoView({behavior: 'smooth'}); };
  kartuKelas.append(b);
});
$('#pills').before(el('h2', 'Pilih Kelas Kamu'), kartuKelas);
