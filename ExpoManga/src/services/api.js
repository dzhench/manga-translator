const BASE_URL = 'http://192.168.0.219:8000/api';

export async function getMangaList() {
  const response = await fetch(`${BASE_URL}/manga/`);
  if (!response.ok) throw new Error('Failed to fetch library');
  return response.json();
}

export async function uploadManga(fileUri, fileName, mimeType) {
  const formData = new FormData();
  formData.append('file', { uri: fileUri, name: fileName, type: mimeType });

  const response = await fetch(`${BASE_URL}/upload/`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || `Upload failed: HTTP ${response.status}`);
  }
  return response.json();
}

export async function fetchPage(mangaId, pageNum) {
  const response = await fetch(`${BASE_URL}/page/?manga_id=${mangaId}&page=${pageNum}`);
  if (!response.ok) throw new Error(`Failed to fetch page ${pageNum}`);
  return response.json(); // { page_b64, translation }
}

export async function translatePage(mangaId, pageNum) {
  const response = await fetch(`${BASE_URL}/translate/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ manga_id: mangaId, page: pageNum }),
  });
  if (!response.ok) throw new Error('Translation failed');
  return response.json();
}

export async function updateProgress(mangaId, lastPage) {
  await fetch(`${BASE_URL}/progress/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ manga_id: mangaId, last_page: lastPage }),
  });
}

export async function deleteManga(mangaId) {
  await fetch(`${BASE_URL}/manga/${mangaId}/`, { method: 'DELETE' });
}

export async function getNotes(mangaId, pageNum = null) {
  const url = pageNum !== null
    ? `${BASE_URL}/notes/?manga_id=${mangaId}&page=${pageNum}`
    : `${BASE_URL}/notes/?manga_id=${mangaId}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Failed to fetch notes');
  return response.json();
}

export async function createNote(mangaId, pageNumber, text, x, y) {
  const response = await fetch(`${BASE_URL}/notes/create/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ manga_id: mangaId, page_number: pageNumber, text, x, y }),
  });
  if (!response.ok) throw new Error('Failed to create note');
  return response.json();
}

export async function deleteNote(noteId) {
  await fetch(`${BASE_URL}/notes/${noteId}/`, { method: 'DELETE' });
}