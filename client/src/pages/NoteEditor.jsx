import { History, Save, Share2, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { io } from 'socket.io-client'
import { api } from '../api/client'
import { useAuth } from '../auth/AuthContext'

export function NoteEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { token } = useAuth()
  const [note, setNote] = useState(null)
  const [role, setRole] = useState('')
  const [content, setContent] = useState('')
  const [status, setStatus] = useState('Loading...')
  const [email, setEmail] = useState('')
  const [versions, setVersions] = useState([])
  const socketRef = useRef(null)
  const remoteUpdateRef = useRef(false)
  const titleRef = useRef('')
  const loadedNoteId = note?._id

  const canShare = role === 'owner'

  useEffect(() => {
    api.get(`/notes/${id}`).then(({ data }) => {
      setNote(data.note)
      setRole(data.role)
      setContent(data.note.content)
      titleRef.current = data.note.title
      setStatus('Saved')
    })
    api.get(`/notes/${id}/versions`).then(({ data }) => setVersions(data.versions))
  }, [id])

  useEffect(() => {
    if (!token) return
    const socket = io('http://localhost:4000', { auth: { token } })
    socketRef.current = socket

    socket.emit('join-note', id)
    socket.on('receive-note', (incoming) => {
      remoteUpdateRef.current = true
      setContent(incoming)
      setStatus('Live update received')
    })

    return () => {
      socket.emit('leave-note', id)
      socket.disconnect()
    }
  }, [id, token])

  useEffect(() => {
    if (!loadedNoteId) return
    if (remoteUpdateRef.current) {
      remoteUpdateRef.current = false
      return
    }

    setStatus('Editing...')
    socketRef.current?.emit('note-change', { noteId: id, content })

    const timeout = setTimeout(async () => {
      const { data } = await api.put(`/notes/${id}`, { content, title: titleRef.current })
      setNote(data.note)
      titleRef.current = data.note.title
      setStatus('Saved')
      const versionsResponse = await api.get(`/notes/${id}/versions`)
      setVersions(versionsResponse.data.versions)
    }, 1000)

    return () => clearTimeout(timeout)
  }, [content, id, loadedNoteId])

  const collaboratorNames = useMemo(() => note?.collaborators.map((user) => user.name).join(', ') || 'No collaborators', [note])

  async function share(event) {
    event.preventDefault()
    const { data } = await api.post(`/notes/${id}/share`, { email })
    setNote(data.note)
    setEmail('')
  }

  async function deleteNote() {
    await api.delete(`/notes/${id}`)
    navigate('/')
  }

  async function restore(versionId) {
    const { data } = await api.post(`/notes/${id}/versions/${versionId}/restore`)
    setNote(data.note)
    titleRef.current = data.note.title
    setContent(data.note.content)
    setStatus('Restored')
  }

  if (!note) return <div className="screen-center">Opening note...</div>

  return (
    <main className="editor-shell">
      <aside className="editor-sidebar">
        <button className="ghost-button" onClick={() => navigate('/')} type="button">
          Back
        </button>
        <div>
          <p className="eyebrow">{role}</p>
          <h1>{note.title}</h1>
          <p>{status}</p>
        </div>
        <div className="meta-box">
          <p>Owner: {note.owner.name}</p>
          <p>{collaboratorNames}</p>
        </div>
        {canShare && (
          <form className="share-form" onSubmit={share}>
            <label>
              Share by email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <button className="icon-text-button" type="submit">
              <Share2 size={18} /> Share
            </button>
          </form>
        )}
        {canShare && (
          <button className="danger-button" onClick={deleteNote} type="button">
            <Trash2 size={18} /> Delete
          </button>
        )}
      </aside>

      <section className="editor-main">
        <div className="editor-toolbar">
          <span>
            <Save size={17} /> Autosaves after 1 second
          </span>
          <span>
            <History size={17} /> {versions.length} versions
          </span>
        </div>
        <textarea value={content} onChange={(event) => setContent(event.target.value)} spellCheck="true" />
      </section>

      <aside className="versions-panel">
        <h2>Version history</h2>
        {versions.map((version) => (
          <button key={version._id} type="button" onClick={() => restore(version._id)}>
            <span>{new Date(version.savedAt).toLocaleString()}</span>
            <small>{version.content.slice(0, 90) || 'Blank note'}</small>
          </button>
        ))}
      </aside>
    </main>
  )
}
