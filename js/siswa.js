let idEdit = '', siswa = [], hadir = {}, kelasPilih = '';
const ikon = {dashboard:'layout-dashboard',materi:'book-open',siswa:'users',hadir:'clipboard-check',nilai:'award',pengaturan:'settings',akun:'user-cog'};
$$('nav [data-hal]').forEach(b => { const i = el('i'); i.dataset.lucide = ikon[b.dataset.hal]; b.prepend(i); });
const merek = $('.brand').cloneNode(true);
$('nav').prepend(merek);
$('nav').append($('#btnKeluar'));
const judul = el('h1', '', 'judul'), chip = el('span', '', 'badge'), nama = el('b');
$('header').append(judul, chip, nama);
if (window.lucide) lucide.createIcons();

const hariIni = new Date().toLocaleDateString('en-CA'); // yyyy-mm-dd lokal
$('#tgl').value = hariIni;
const th = +hariIni.slice(0, 4), ganjil = +hariIni.slice(5, 7) >= 7;
chip.textContent = 'Semester ' + (ganjil ? 'Ganjil ' + th + '/' + (th + 1) : 'Genap ' + (th - 1) + '/' + th);

const layarLama = layar, halamanLama = halaman;
layar = id => {
  layarLama(id);
  document.body.classList.toggle('admin', id === 'app');
  nama.textContent = user ? user.nama : '';
};
halaman = id => {
  halamanLama(id);
  judul.textContent = $('nav [data-hal="' + id + '"]').textContent;
  merek.querySelector('b').textContent = $('header [data-nama]').textContent;
  const logoAsal = $('header [data-logo]'), logoNav = merek.querySelector('img');
  logoNav.src = logoAsal.src; logoNav.hidden = logoAsal.hidden;
  if (['dashboard','siswa','hadir'].includes(id)) { gambarSiswa(); muatSiswa(); }
};
function terima(r) {
  siswa = r.siswa; hadir = r.hadir;
  $('#nSiswa').textContent = siswa.length;
  $('#nMateri').textContent = r.materi;
  $('#nHadir').textContent = r.persen + '%';
  const pilih = $('#rombel').value;
  $('#rombel').replaceChildren(...[...new Set(siswa.map(s => s.rombel))].sort().map(x => new Option('Kelas ' + x, x)));
  if (siswa.some(s => s.rombel === pilih)) $('#rombel').value = pilih;
  gambarSiswa();
  if (r.info) toast(r.info);
}
function muatSiswa() { return api('siswaData', {tanggal: $('#tgl').value}).then(terima); }
function gambarSiswa() {
  const q = $('#cari').value.toLowerCase();
  $('#kelasSiswa').replaceChildren(...['','1','2','3','4','5','6'].map(k => {
    const jumlah = siswa.filter(s => !k || s.kelas === k).length;
    const b = el('button', (k ? 'Kelas ' + k : 'Semua') + ' (' + jumlah + ')', k === kelasPilih ? 'pill aktif' : 'pill');
    b.onclick = () => { kelasPilih = k; if (k) $('#s_kelas').value = k + 'A'; gambarSiswa(); };
    return b;
  }));
  $('#tabelSiswa').replaceChildren(...siswa.filter(s => (!kelasPilih || s.kelas === kelasPilih) && (s.nama + s.nisn + s.rombel).toLowerCase().includes(q)).map(s => {
    const tr = el('tr');
    [s.nisn, s.nama, s.jk, s.rombel].forEach(v => tr.append(el('td', v)));
    const h = el('button', 'Hapus', 'hapus');
    h.onclick = () => {
      if (h.textContent === 'Hapus') { h.textContent = 'Yakin?'; return; }
      tr.remove(); api('siswaHapus', {id: s.id, tanggal: $('#tgl').value}).then(terima).catch(gambarSiswa);
    };
    const u = el('button', 'Edit', 'pill');
    u.onclick = () => {
      idEdit = s.id;
      ['nis','nisn','nama','jk'].forEach(k => $('#s_' + k).value = s[k]);
      $('#s_kelas').value = s.rombel; $('#tambahSiswa').textContent = 'Simpan Perubahan';
      $('#s_nama').scrollIntoView({behavior: 'smooth', block: 'center'});
    };
    const td = el('td'); td.append(u, h); tr.append(td);
    return tr;
  }));
  const kelasIni = siswa.filter(s => s.rombel === $('#rombel').value);
  $('#daftarHadir').replaceChildren(...kelasIni.map(s => {
    const row = el('div', '', 'card absen');
    row.append(el('b', s.nama));
    const grup = el('div', '', 'hsia');
    'HSIA'.split('').forEach(k => {
      const b = el('button', k, hadir[s.id] === k ? k : '');
      b.setAttribute('aria-pressed', hadir[s.id] === k);
      b.onclick = () => { hadir[s.id] = k; gambarSiswa(); };
      grup.append(b);
    });
    row.append(grup);
    return row;
  }));
  if (!kelasIni.length) $('#daftarHadir').append(el('p', 'Belum ada siswa. Isi lewat menu Data Siswa.'));
}
$('#cari').oninput = gambarSiswa;
$('#rombel').onchange = gambarSiswa;
$('#tgl').onchange = () => { hadir = {}; gambarSiswa(); muatSiswa(); };
$('#semua').onclick = () => { siswa.filter(s => s.rombel === $('#rombel').value).forEach(s => hadir[s.id] = 'H'); gambarSiswa(); };
$('#simpanHadir').onclick = e => {
  const data = {};
  siswa.filter(s => s.rombel === $('#rombel').value && hadir[s.id]).forEach(s => data[s.id] = hadir[s.id]);
  api('hadirSimpan', {tanggal: $('#tgl').value, data: data}, e.target).then(r => { terima(r); toast('Kehadiran tersimpan.'); });
};
const KOLOM = ['NIS','NISN','Nama','L/P','Kelas'];
let barisImpor = [];
function kirimSiswa(baris, tombol) {
  return api('siswaImpor', {teks: baris.map(r => r.join('\t')).join('\n'), tanggal: $('#tgl').value}, tombol).then(r => { terima(r); return r; });
}
$('#tambahSiswa').onclick = e => {
  const v = k => $('#s_' + k).value.trim();
  if (!v('nama') || !/^[1-6][A-Za-z]?$/.test(v('kelas'))) return toast('Isi nama dan kelas (contoh 4A).');
  if (idEdit) {
    const d = {id: idEdit, tanggal: $('#tgl').value};
    ['nis','nisn','nama','jk','kelas'].forEach(k => d[k] = v(k));
    return api('siswaUbah', d, e.target).then(r => {
      terima(r); idEdit = ''; e.target.textContent = 'Tambah Siswa';
      ['nis','nisn','nama'].forEach(k => $('#s_' + k).value = '');
    });
  }
  const awal = siswa.length;
  kirimSiswa([['nis','nisn','nama','jk','kelas'].map(v)], e.target).then(r => {
    if (r.siswa.length > awal) ['nis','nisn','nama'].forEach(k => $('#s_' + k).value = '');
  });
};
$('#templat').onclick = () => {
  if (!window.XLSX) return toast('Pustaka Excel belum termuat.');
  const ws = XLSX.utils.aoa_to_sheet([KOLOM]), wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Siswa');
  XLSX.writeFile(wb, 'templat_siswa.xlsx');
};
$('#fileSiswa').onchange = e => {
  const f = e.target.files[0];
  barisImpor = []; $('#impor').disabled = true; $('#pratinjau').textContent = '';
  if (!f) return;
  if (!window.XLSX) return toast('Pustaka Excel belum termuat.');
  f.arrayBuffer().then(buf => {
    const wb = XLSX.read(buf, {raw: /\.csv$/i.test(f.name)});
    const data = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {header: 1, raw: false, defval: ''});
    const bersih = x => String(x).toLowerCase().replace(/[^a-z]/g, '');
    const namaKolom = ['nama','namasiswa','namalengkap','namapesertadidik'];
    const kepala = data.slice(0, 20).findIndex(r => r.some(x => namaKolom.includes(bersih(x))));
    if (kepala < 0) return tampil('Gagal: tidak ada kolom berjudul "Nama" di 20 baris pertama.');
    const judul = Array.from(data[kepala], bersih);
    const posisi = [['nis','nomorinduk'], ['nisn'], namaKolom, ['lp','jk','jeniskelamin'], ['kelas','rombel']]
      .map(alias => judul.findIndex(j => alias.includes(j)));
    const bawaan = $('#kelasImpor').value;
    if (posisi[4] < 0 && !bawaan.trim()) return tampil('Berkas tidak punya kolom Kelas. Isi "Kelas untuk berkas ini", lalu pilih berkas lagi.');
    const romawi = {I:'1', II:'2', III:'3', IV:'4', V:'5', VI:'6'};
    const kelasBaku = x => String(x).toUpperCase().replace(/KELAS|[^0-9A-Z]/g, '').replace(/^(VI|IV|V|I{1,3})(?=[A-H]?$)/, m => romawi[m]);
    barisImpor = data.slice(kepala + 1).filter(r => /[a-z]{2}/i.test(r[posisi[2]] || '')).map(r => {
      const c = posisi.map(i => i < 0 ? '' : String(r[i] || '').replace(/[\t\r\n]/g, ' ').trim());
      if (/^\d{7,9}$/.test(c[1])) c[1] = c[1].padStart(10, '0'); // nol di depan NISN
      const jk = c[3].toUpperCase();
      c[3] = /^(L|LK|LAKI|PRIA)/.test(jk) ? 'L' : /^(P|PR|PEREMPUAN|WANITA)$/.test(jk) ? 'P' : jk;
      c[4] = kelasBaku(c[4] || bawaan);
      return c;
    });
    $('#pratinjau').textContent = barisImpor.length + ' siswa terbaca' + (barisImpor.length ? ', contoh: ' + barisImpor[0].join(' · ') : '.');
    $('#impor').disabled = !barisImpor.length;
  }).catch(() => tampil('Berkas tidak bisa dibaca.'));
};
const tampil = t => $('#pratinjau').textContent = t;
$('#impor').onclick = e => {
  tampil('Menyimpan ' + barisImpor.length + ' data…');
  kirimSiswa(barisImpor, e.target).then(r => {
    tampil(r.info); barisImpor = []; $('#fileSiswa').value = ''; $('#impor').disabled = true;
  }).catch(err => tampil('Gagal menyimpan: ' + err.message));
};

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
