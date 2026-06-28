import { Note } from '../models/Note.js'

export async function loadAccessibleNote(req, res, next) {
  const note = await Note.findById(req.params.id)
  if (!note) return res.status(404).json({ message: 'Note not found' })

  const userId = req.user._id.toString()
  const isOwner = note.owner.toString() === userId
  const isCollaborator = note.collaborators.some((id) => id.toString() === userId)

  if (!isOwner && !isCollaborator) {
    return res.status(403).json({ message: 'You do not have access to this note' })
  }

  req.note = note
  req.isOwner = isOwner
  next()
}

export function requireOwner(req, res, next) {
  if (!req.isOwner) {
    return res.status(403).json({ message: 'Only the owner can perform this action' })
  }
  next()
}
