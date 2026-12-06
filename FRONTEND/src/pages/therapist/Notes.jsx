import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { apiGet, apiPost, apiPut, apiDelete } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import useEntitlement from '../../hooks/useEntitlement';
import { useUpgrade } from '../../context/UpgradeContext';
import NoteEditor from '../../components/notes/NoteEditor';
import { TEMPLATES } from '../../components/notes/templates';

const blank = { id: null, title: '', type: 'private', format: 'freeform', session: '', content: '' };

export default function Notes() {
  const { id } = useParams();
  const { therapist } = useAuth();
  const { can, blocked } = useEntitlement();
  const { showUpgrade } = useUpgrade();
  const [client, setClient] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [notes, setNotes] = useState([]);
  const [form, setForm] = useState(blank);
  const [editorKey, setEditorKey] = useState(0); // changing the key reloads the editor with new content
  const [message, setMessage] = useState('');

  function loadNotes() {
    apiGet(`/notes?client=${id}`).then(setNotes).catch((e) => setMessage(e.message));
  }

  useEffect(() => {
    if (!therapist) return;
    apiGet(`/clients/${id}`)
      .then((d) => {
        setClient(d.client);
        setSessions(d.sessions);
      })
      .catch((e) => setMessage(e.message));
    loadNotes();
  }, [therapist, id]);

  if (!therapist) return <Navigate to="/login" />;
  if (!client) return <p style={{ padding: 32 }}>{message || 'Loading...'}</p>;

  function startNew(format = 'freeform') {
    if (format !== 'freeform' && !can('noteTemplates')) return showUpgrade(blocked('noteTemplates'));
    setForm({ ...blank, format, content: TEMPLATES[format].html });
    setEditorKey((k) => k + 1);
    setMessage('');
  }

  function openNote(n) {
    setForm({ id: n.id, title: n.title, type: n.type, format: n.format, session: n.session || '', content: n.content });
    setEditorKey((k) => k + 1);
    setMessage('');
  }

  async function save(e) {
    e.preventDefault();
    const wasShared = notes.find((n) => n.id === form.id)?.type === 'shared';
    if (form.type === 'shared' && !wasShared && !window.confirm('This note will be visible to the client in their portal. Continue?')) return;

    const body = {
      client: id,
      title: form.title,
      type: form.type,
      format: form.format,
      session: form.session || null,
      content: form.content,
    };
    try {
      const saved = form.id ? await apiPut(`/notes/${form.id}`, body) : await apiPost('/notes', body);
      setForm({ ...form, id: saved.id });
      setMessage('Saved');
      loadNotes();
    } catch (err) {
      if (err.code === 'UPGRADE_REQUIRED') showUpgrade(err.data);
      else setMessage(err.message);
    }
  }

  async function remove() {
    if (!form.id || !window.confirm('Delete this note permanently?')) return;
    await apiDelete(`/notes/${form.id}`);
    startNew();
    loadNotes();
  }

  const linkable = sessions.filter((s) => ['confirmed', 'completed', 'no_show'].includes(s.status));

  return (
    <div className="booking" style={{ maxWidth: 1000 }}>
      <p><Link to={`/clients/${id}`}>← {client.name}</Link></p>
      <h1>Notes: {client.name}</h1>

      <div className="notes-layout">
        <div>
          <div className="row">
            <button onClick={() => startNew()}>+ Freeform</button>
            <button onClick={() => startNew('soap')}>+ SOAP {!can('noteTemplates') && '🔒'}</button>
            <button onClick={() => startNew('dap')}>+ DAP {!can('noteTemplates') && '🔒'}</button>
          </div>
          {notes.map((n) => (
            <div key={n.id} className="service-card note-item" onClick={() => openNote(n)}>
              <span className={`badge ${n.type}`}>{n.type}</span> <strong>{n.title || 'Untitled'}</strong>
              <br />
              <small>{new Date(n.updatedAt).toLocaleString()}</small>
            </div>
          ))}
          {notes.length === 0 && <p>No notes yet.</p>}
        </div>

        <form onSubmit={save} className="card" style={{ maxWidth: 'none' }}>
          <input placeholder="Title (optional)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div className="row">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="private">Private (only you)</option>
              <option value="shared">Shared with client</option>
            </select>
            <select value={form.session} onChange={(e) => setForm({ ...form, session: e.target.value })}>
              <option value="">Not linked to a session</option>
              {linkable.map((s) => (
                <option key={s._id} value={s._id}>{new Date(s.startTime).toLocaleString()}</option>
              ))}
            </select>
          </div>
          {form.type === 'shared' && <small>The client will see this note in their portal.</small>}

          <NoteEditor key={editorKey} initialHtml={form.content} onChange={(html) => setForm((f) => ({ ...f, content: html }))} />

          <div className="row">
            <button type="submit">Save note</button>
            {form.id && <button type="button" onClick={remove}>Delete</button>}
          </div>
          {message && <p>{message}</p>}
        </form>
      </div>
    </div>
  );
}
