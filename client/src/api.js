/* Talks to the GameBazaar server on the same address the page was loaded from. */
export async function api(method, url, body) {
  const r = await fetch(url, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  let d = {};
  try { d = await r.json(); } catch (e) {}
  if (!r.ok) { const e = new Error(d.error || 'Something went wrong (' + r.status + ').'); e.status = r.status; e.data = d; throw e; }
  return d;
}

/* Raw upload of one file (streamed from disk by the browser, never read into memory). */
export function put(url, blob, type, onProgress) {
  return new Promise((ok, no) => {
    const x = new XMLHttpRequest();
    x.open('PUT', url);
    x.setRequestHeader('Content-Type', type || 'application/octet-stream');
    x.upload.onprogress = (e) => onProgress && onProgress(e.loaded);
    x.onload = () => {
      if (x.status < 300) return ok();
      let m = 'Upload failed (' + x.status + ').';
      try { m = JSON.parse(x.responseText).error || m; } catch (e) {}
      no(new Error(m));
    };
    x.onerror = () => no(new Error('Lost the connection to the server during the upload.'));
    x.send(blob);
  });
}

const dataBlob = async (d) => (await fetch(d)).blob();

/* Uploads cover, screenshots and the bundle of files, then tells the server to total them up. */
export async function uploadJob(kind, id, { cover, shots = [], files = [], label }, onStatus) {
  const q = encodeURIComponent;
  if (cover) { onStatus('Uploading cover…', 0); await put(`/api/upload/${kind}/${id}?part=cover`, await dataBlob(cover), 'image/jpeg'); }
  for (let i = 0; i < shots.length; i++) { onStatus(`Uploading screenshot ${i + 1} of ${shots.length}…`, 0); await put(`/api/upload/${kind}/${id}?part=shot&n=${i}`, await dataBlob(shots[i]), 'image/jpeg'); }
  const total = files.reduce((n, f) => n + f.file.size, 0) || 1;
  let done = 0;
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const base = done;
    onStatus(`Uploading ${i + 1} of ${files.length}: ${f.rel.split('/').pop()}`, base / total);
    await put(`/api/upload/${kind}/${id}?path=${q(f.rel)}`, f.file, 'application/octet-stream', (loaded) => onStatus(`Uploading ${i + 1} of ${files.length}: ${f.rel.split('/').pop()}`, (base + loaded) / total));
    done += f.file.size;
  }
  onStatus('Finishing…', 1);
  return api('POST', `/api/${kind}s/${id}/finalize`, { name: label });
}
