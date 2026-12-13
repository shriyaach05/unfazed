import { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { apiGet, apiPost, apiPut, apiDelete } from '../../api/api';
import { useAuth } from '../../context/AuthContext';
import useEntitlement from '../../hooks/useEntitlement';
import { useUpgrade } from '../../context/UpgradeContext';
import NoteEditor from '../../components/notes/NoteEditor';
import AppShell from '../../components/layout/AppShell';
import PageHeader from '../../components/layout/PageHeader';
import Loading from '../../components/common/Loading';
import Icon from '../../components/common/Icon';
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
  if (!client) return <AppShell>{message ? <p className="error">{message}</p> : <Loading />}</AppShell>;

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
    <AppShell>
      <PageHeader back={{ to: `/clients/${id}`, label: client.name }} title={`Notes: ${client.name}`} />

      <div className="notes-layout">
        <div>
          <div className="row" style={{ marginBottom: 12 }}>
            <button className="btn-sm" onClick={() => startNew()}>+ Freeform</button>
            <button className="btn-sm btn-quiet" onClick={() => startNew('soap')}>+ SOAP {!can('noteTemplates') && <Icon name="lock" size={14} />}</button>
            <button className="btn-sm btn-quiet" onClick={() => startNew('dap')}>+ DAP {!can('noteTemplates') && <Icon name="lock" size={14} />}</button>
          </div>
          <div className="stack">
            {notes.map((n) => (
              <div key={n.id} className={`item click note-item ${n.id === form.id ? 'active' : ''}`} onClick={() => openNote(n)}>
                <div className="item-main">
                  <strong>{n.title || 'Untitled'}</strong>
                  <small>{new Date(n.updatedAt).toLocaleString()}</small>
                </div>
                <span className={`badge ${n.type}`}>{n.type}</span>
              </div>
            ))}
          </div>
          {notes.length === 0 && <p className="empty">No notes yet. Start one with the buttons above.</p>}
        </div>

        <form onSubmit={save} className="card">
          <input aria-label="Note title" placeholder="Title (optional)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div className="row">
            <select aria-label="Visibility" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="private">Private (only you)</option>
              <option value="shared">Shared with client</option>
            </select>
            <select aria-label="Linked session" value={form.session} onChange={(e) => setForm({ ...form, session: e.target.value })}>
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
            {form.id && <button type="button" className="btn-danger" onClick={remove}>Delete</button>}
            {message && <span className={message === 'Saved' ? 'notice' : 'error'} role="status">{message}</span>}
          </div>
        </form>
      </div>
    </AppShell>
  );
}
