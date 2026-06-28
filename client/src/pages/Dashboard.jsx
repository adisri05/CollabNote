import { FileText, LogOut, Plus, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../auth/AuthContext'

export function Dashboard() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [notes, setNotes] = useState([])
  const [title, setTitle] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/notes').then(({ data }) => setNotes(data.notes)).finally(() => setLoading(false))
  }, [])

  const grouped = useMemo(
    () => ({
      owned: notes.filter((note) => note.owner._id === user._id),
      shared: notes.filter((note) => note.owner._id !== user._id),
    }),
    [notes, user._id],
  )

  async function createNote(event) {
    event.preventDefault()
    const { data } = await api.post('/notes', { title: title || 'Untitled note' })
    navigate(`/notes/${data.note._id}`)
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">CollabNote</p>
          <h1>Notes workspace</h1>
        </div>
        <button className="icon-text-button" onClick={logout} type="button">
          <LogOut size={18} /> Logout
        </button>
      </header>

      <section className="create-band">
        <div>
          <h2>Start a shared note</h2>
          <p>Signed in as {user.name}</p>
        </div>
        <form onSubmit={createNote} className="create-form">
          <input placeholder="Note title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <button className="primary-button" type="submit">
            <Plus size={18} /> New note
          </button>
        </form>
      </section>

      {loading ? (
        <div className="screen-center">Loading notes...</div>
      ) : (
        <>
          <NoteSection title="Owned by you" notes={grouped.owned} empty="Create your first note to begin." />
          <NoteSection title="Shared with you" notes={grouped.shared} empty="Shared notes will appear here." />
        </>
      )}
    </main>
  )
}

function NoteSection({ title, notes, empty }) {
  return (
    <section className="notes-section">
      <h2>{title}</h2>
      {notes.length === 0 ? (
        <p className="empty-state">{empty}</p>
      ) : (
        <div className="note-grid">
          {notes.map((note) => (
            <Link className="note-card" to={`/notes/${note._id}`} key={note._id}>
              <FileText size={22} />
              <h3>{note.title}</h3>
              <p>Owner: {note.owner.name}</p>
              <p>Updated {new Date(note.updatedAt).toLocaleString()}</p>
              <span>
                <Users size={16} /> {note.collaborators.length}
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}
