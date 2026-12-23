(() => {
  const statis = $('#statis');
  if ($('#semAktif')) return statis.remove(); // NilaiUI sudah menyediakan menu ini
  const label = v => v.replace('|', ' ');
  const pasang = r => {
    ['#t_aktif', '#periode', '#periodeHadir', '#t_cakupan'].forEach(id => {
      const s = $(id);
      if (!s) return;
      s.replaceChildren(...r.list.map(v => new Option(label(v), v)));
      if (id === '#t_cakupan') s.prepend(new Option('Semua data', '', true, true)); else s.value = r.aktif;
    });
    const chip = $('header>.badge');
    if (chip) chip.textContent = 'Semester ' + label(r.aktif);
  };
  const muat = () => api('semesterData').then(pasang);
  const layarDasar = layar;
  layar = id => { layarDasar(id); if (id === 'app') muat(); };
  $('[data-hal="pengaturan"]').addEventListener('click', muat);
  $('#t_pakai').onclick = e => api('semesterAktif', {semester: $('#t_aktif').value}, e.target).then(r => { pasang(r); toast('Semester aktif diganti.'); });
  $('#t_tambah').onclick = e => api('semesterTambah', {semester: $('#t_jenis').value + '|' + $('#t_tahun').value.trim()}, e.target)
    .then(r => { pasang(r); $('#t_tahun').value = ''; toast('Semester ditambahkan.'); });
  $('#t_unduh').onclick = e => api('backup', {semester: $('#t_cakupan').value}, e.target).then(b => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(b)], {type: 'application/json'}));
    a.download = 'backup_PJOK_' + (b.semester || 'semua').replace(/[|\/]/g, '-') + '_' + new Date().toLocaleDateString('en-CA') + '.json';
    document.body.append(a); a.click(); a.remove();
  });
  let yakin = false;
  $('#t_file').onchange = () => { yakin = false; $('#t_pulih').textContent = 'Restore'; };
  $('#t_pulih').onclick = e => {
    const f = $('#t_file').files[0], tombol = e.target;
    if (!f) return toast('Pilih berkas backup dulu.');
    if (!yakin) { yakin = true; tombol.textContent = 'Yakin? Data akan ditimpa'; return; }
    f.text().then(t => api('restore', {backup: JSON.parse(t)}, tombol))
      .then(() => $('#t_info').textContent = 'Restore selesai. Muat ulang halaman ini.')
      .catch(err => $('#t_info').textContent = 'Restore gagal: ' + err.message)
      .finally(() => { yakin = false; tombol.textContent = 'Restore'; });
  };
})();


(() => {
if ($('#nk_asal')) return; // sudah disediakan SiswaUI
// ---- Naik Kelas ----
$('#kelasSiswa').insertAdjacentHTML('beforebegin', '<div class="card"><h3>Naik Kelas</h3><p>Mulai dari kelas 6, lalu 5, 4, dan seterusnya. Unduh rekap dan backup terlebih dahulu.</p><div class="grid"><label>Dari kelas<select id="nk_asal"></select></label><label>Ke kelas<input id="nk_tujuan"></label></div><p>Hilangkan centang untuk siswa yang tinggal kelas.</p><div id="nk_daftar"></div><label class="cek"><input id="nk_gabung" type="checkbox"> Gabungkan dengan siswa yang sudah ada di kelas tujuan</label><button id="nk_proses" class="btn">Naikkan Kelas</button></div>');
let nkTanda = '', nkYakin = false;
function nkBatal() { nkYakin = false; $('#nk_proses').textContent = 'Naikkan Kelas'; }
function nkIsi() {
  const kelasAda = [...new Set(siswa.map(s => s.rombel))].sort().reverse(), lama = $('#nk_asal').value;
  $('#nk_asal').replaceChildren(...kelasAda.map(k => new Option('Kelas ' + k, k)));
  if (kelasAda.includes(lama)) $('#nk_asal').value = lama;
  const asal = $('#nk_asal').value, murid = siswa.filter(s => s.rombel === asal), tanda = asal + murid.map(s => s.id);
  if (tanda === nkTanda) return;
  nkTanda = tanda; nkBatal(); $('#nk_gabung').checked = false;
  $('#nk_tujuan').value = !asal ? '' : asal[0] === '6' ? 'LULUS' : (+asal[0] + 1) + asal.slice(1);
  $('#nk_tujuan').disabled = asal.charAt(0) === '6';
  $('#nk_daftar').replaceChildren(...murid.map(s => {
    const l = el('label', '', 'cek'), c = el('input');
    c.type = 'checkbox'; c.checked = true; c.value = s.id;
    l.append(c, ' ' + s.nama); return l;
  }));
}
const nkGambar = gambarSiswa;
gambarSiswa = () => { nkGambar(); nkIsi(); };
$('#nk_asal').onchange = nkIsi;
$('#nk_daftar').onchange = $('#nk_tujuan').oninput = nkBatal;
$('#nk_proses').onclick = e => {
  const ids = [...$$('#nk_daftar input:checked')].map(c => c.value), tujuan = $('#nk_tujuan').value.toUpperCase().trim();
  if (!ids.length) return toast('Pilih siswa dulu.');
  if (!nkYakin) { nkYakin = true; e.target.textContent = 'Yakin? ' + ids.length + ' siswa ke ' + tujuan; return; }
  api('siswaNaik', {asal: $('#nk_asal').value, tujuan: tujuan, ids: ids, gabung: $('#nk_gabung').checked, tanggal: $('#tgl').value}, e.target)
    .then(r => {
      kelasPilih = tujuan === 'LULUS' ? '' : tujuan[0];
      terima(r);
      if (tujuan !== 'LULUS') $('#rombel').value = tujuan;
      gambarSiswa();
      $('#kelasSiswa').scrollIntoView({behavior: 'smooth'});
    }).finally(nkBatal);
};
if (siswa.length) gambarSiswa();
})();


(() => {
  if ($('#judul_absen')) return $('#kopCetak').remove(); // JavaScript sudah menyediakan kolomnya
  const kunci = ['judul_absen', 'judul_nilai', 'nama_sekolah', 'kop_baris3'];
  const isi = s => kunci.forEach(k => $('#c_' + k).value = String(s[k] || '').replace(/^'/, ''));
  $('[data-hal="pengaturan"]').addEventListener('click', () => api('ambilPengaturan').then(isi));
  $('#c_simpan').onclick = e => {
    const d = {};
    kunci.forEach(k => d[k] = $('#c_' + k).value);
    api('simpanPengaturan', d, e.target).then(() => api('ambilPengaturan')).then(s => {
      isi(s);
      if ($('#nama_sekolah')) $('#nama_sekolah').value = d.nama_sekolah;
      toast(s.judul_absen === undefined ? 'Gagal: file Kode masih versi lama.' : 'KOP cetakan tersimpan.');
    });
  };
})();
