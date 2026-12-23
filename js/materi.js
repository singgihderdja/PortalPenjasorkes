let publikData = [], kelolaData = [], kelas = '1', gambar = '';
const el = (tag, teks, cls) => { const e = document.createElement(tag); e.textContent = teks || ''; if (cls) e.className = cls; return e; };

function tampilPublik() {
  $('#pills').replaceChildren(...['1','2','3','4','5','6'].map(k => {
    const b = el('button', 'Kelas ' + k, k === kelas ? 'pill aktif' : 'pill');
    b.onclick = () => { kelas = k; $('#baca').replaceChildren(); tampilPublik(); };
    return b;
  }));
  const list = publikData.filter(x => x.kelas === kelas);
  $('#topik').replaceChildren(...list.map(x => {
    const b = el('button', x.topik + ' · ' + x.judul, 'item');
    b.onclick = () => baca(x);
    return b;
  }));
  if (!list.length) $('#topik').append(el('p', 'Belum ada materi untuk kelas ini.'));
}
function baca(x) {
  const w = $('#baca');
  w.replaceChildren(el('h2', x.judul));
  if (x.gambar_id) {
    const i = el('img'); i.alt = x.judul; i.loading = 'lazy';
    i.src = 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(x.gambar_id) + '&sz=w1000';
    w.append(i);
  }
  w.append(el('p', x.isi, 'isi'));
  const yt = x.video_url.match(/(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/), dr = x.video_url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  if (yt || dr) {
    const f = el('iframe'); f.allowFullscreen = true; f.title = 'Video ' + x.judul;
    f.src = yt ? 'https://www.youtube.com/embed/' + yt[1] : 'https://drive.google.com/file/d/' + dr[1] + '/preview';
    w.append(f);
  }
  w.scrollIntoView({behavior: 'smooth'});
}
function muatPublik() {
  try { publikData = JSON.parse(localStorage.getItem('materi') || '[]'); } catch (e) {}
  tampilPublik(); // tampil dulu dari cache, lalu segarkan
  api('publikMateri').then(d => {
    publikData = d; tampilPublik();
    try { localStorage.setItem('materi', JSON.stringify(d)); } catch (e) {}
  });
}
function tampilKelola() {
  $('#daftarMateri').replaceChildren(...kelolaData.map(x => {
    const row = el('div', '', 'baris');
    const e = el('button', 'Kelas ' + x.kelas + ' · ' + x.topik + ' · ' + x.judul, 'item');
    const h = el('button', 'Hapus', 'hapus');
    e.onclick = () => isiMateri(x);
    let yakin = false;
    h.onclick = () => {
      if (!yakin) { yakin = true; h.textContent = 'Yakin?'; return; }
      const cadang = kelolaData;
      kelolaData = kelolaData.filter(y => y.id !== x.id); tampilKelola(); // optimistis
      api('materiHapus', {id: x.id}).then(d => { kelolaData = d; isiMateri(); muatPublik(); })
        .catch(() => { kelolaData = cadang; tampilKelola(); });
    };
    const urut = [[-1, '↑', 'Naikkan'], [1, '↓', 'Turunkan']].map(([arah, t, label]) => {
      const b = el('button', t, 'pill'); b.setAttribute('aria-label', label);
      b.onclick = () => api('materiUrut', {id: x.id, arah: arah}, b).then(d => { kelolaData = d; tampilKelola(); muatPublik(); });
      return b;
    });
    row.append(...urut, e, el('span', x.status, 'badge ' + x.status), h);
    return row;
  }));
  if (!kelolaData.length) $('#daftarMateri').append(el('p', 'Belum ada materi. Isi formulir untuk menambah.'));
}
function isiMateri(x) {
  x = x || {kelas: '1'};
  ['id','kelas','topik','judul','isi','video_url'].forEach(k => $('#m_' + k).value = String(x[k] || '').replace(/^'/, ''));
  gambar = ''; $('#m_file').value = '';
}
$('#m_file').onchange = e => {
  const f = e.target.files[0];
  if (!f) return;
  const img = new Image();
  img.onload = () => {
    const r = Math.min(1, 1000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = img.width * r; c.height = img.height * r;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    gambar = c.toDataURL('image/jpeg', 0.8);
    URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(f);
};
['Draf','Terbit'].forEach(status => $('#m_' + status).onclick = e => {
  const d = {status: status, gambar: gambar};
  ['id','kelas','topik','judul','isi','video_url'].forEach(k => d[k] = $('#m_' + k).value);
  api('materiSimpan', d, e.target).then(h => { kelolaData = h; tampilKelola(); isiMateri(); muatPublik(); toast('Materi tersimpan.'); });
});
$('#m_baru').onclick = () => isiMateri();
$('[data-hal="materi"]').addEventListener('click', () => {
  tampilKelola();
  api('materiSemua').then(d => { kelolaData = d; tampilKelola(); });
});
muatPublik();
