import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { loadAccessibleNote, requireOwner } from '../middleware/notes.js'
import { Note } from '../models/Note.js'
import { User } from '../models/User.js'
import { Version } from '../models/Version.js'

const router = Router()
const populateNote = [
  { path: 'owner', select: 'name email' },
  { path: 'collaborators', select: 'name email' },
]

async function createSnapshot(note) {
  await Version.create({ noteId: note._id, content: note.content })
  const versions = await Version.find({ noteId: note._id }).sort({ savedAt: -1 }).skip(20).select('_id')
  if (versions.length) {
    await Version.deleteMany({ _id: { $in: versions.map((version) => version._id) } })
  }
}

router.use(requireAuth)

router.get('/', async (req, res) => {
  const notes = await Note.find({
    $or: [{ owner: req.user._id }, { collaborators: req.user._id }],
  })
    .sort({ updatedAt: -1 })
    .populate(populateNote)

  res.json({ notes })
})

router.post('/', async (req, res) => {
  const note = await Note.create({
    title: req.body.title || 'Untitled note',
    content: req.body.content || '',
    owner: req.user._id,
    collaborators: [],
  })
  await createSnapshot(note)
  await note.populate(populateNote)
  res.status(201).json({ note })
})

router.get('/:id', loadAccessibleNote, async (req, res) => {
  await req.note.populate(populateNote)
  res.json({ note: req.note, role: req.isOwner ? 'owner' : 'collaborator' })
})

router.put('/:id', loadAccessibleNote, async (req, res) => {
  if (typeof req.body.title === 'string') req.note.title = req.body.title
  if (typeof req.body.content === 'string') req.note.content = req.body.content
  await req.note.save()
  await createSnapshot(req.note)
  await req.note.populate(populateNote)
  res.json({ note: req.note })
})

router.delete('/:id', loadAccessibleNote, requireOwner, async (req, res) => {
  await Version.deleteMany({ noteId: req.note._id })
  await req.note.deleteOne()
  res.status(204).end()
})

router.post('/:id/share', loadAccessibleNote, requireOwner, async (req, res) => {
  const email = String(req.body.email || '').toLowerCase().trim()
  const collaborator = await User.findOne({ email })
  if (!collaborator) return res.status(404).json({ message: 'No registered user found with that email' })
  if (collaborator._id.equals(req.note.owner)) return res.status(400).json({ message: 'Owner already has access' })

  const hasCollaborator = req.note.collaborators.some((id) => id.equals(collaborator._id))
  if (!hasCollaborator) {
    req.note.collaborators.push(collaborator._id)
    await req.note.save()
  }

  await req.note.populate(populateNote)
  res.json({ note: req.note })
})

router.get('/:id/versions', loadAccessibleNote, async (req, res) => {
  const versions = await Version.find({ noteId: req.note._id }).sort({ savedAt: -1 }).limit(20)
  res.json({ versions })
})

router.post('/:id/versions/:versionId/restore', loadAccessibleNote, async (req, res) => {
  const version = await Version.findOne({ _id: req.params.versionId, noteId: req.note._id })
  if (!version) return res.status(404).json({ message: 'Version not found' })

  req.note.content = version.content
  await req.note.save()
  await createSnapshot(req.note)
  await req.note.populate(populateNote)
  res.json({ note: req.note })
})

export default router
