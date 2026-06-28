import jwt from 'jsonwebtoken'
import { Note } from '../models/Note.js'
import { User } from '../models/User.js'

async function getUserFromSocket(socket) {
  const token = socket.handshake.auth?.token
  if (!token) return null
  const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret')
  return User.findById(payload.sub)
}

async function canAccess(noteId, userId) {
  const note = await Note.findById(noteId).select('owner collaborators')
  if (!note) return false
  return note.owner.equals(userId) || note.collaborators.some((id) => id.equals(userId))
}

export function registerNoteSocket(io) {
  io.use(async (socket, next) => {
    try {
      const user = await getUserFromSocket(socket)
      if (!user) return next(new Error('Authentication required'))
      socket.user = user
      next()
    } catch {
      next(new Error('Invalid token'))
    }
  })

  io.on('connection', (socket) => {
    socket.on('join-note', async (noteId, ack) => {
      if (!(await canAccess(noteId, socket.user._id))) {
        ack?.({ ok: false, message: 'Access denied' })
        return
      }

      socket.join(noteId)
      socket.to(noteId).emit('presence-change', { user: socket.user.name, action: 'joined' })
      ack?.({ ok: true })
    })

    socket.on('note-change', async ({ noteId, content }) => {
      if (!(await canAccess(noteId, socket.user._id))) return
      socket.to(noteId).emit('receive-note', content)
    })

    socket.on('leave-note', (noteId) => {
      socket.leave(noteId)
      socket.to(noteId).emit('presence-change', { user: socket.user.name, action: 'left' })
    })
  })
}
