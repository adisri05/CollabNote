import mongoose from 'mongoose'

const versionSchema = new mongoose.Schema({
  noteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Note', required: true, index: true },
  content: { type: String, default: '' },
  savedAt: { type: Date, default: Date.now, index: true },
})

export const Version = mongoose.model('Version', versionSchema)
