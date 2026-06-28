import mongoose from 'mongoose'

const noteSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, default: 'Untitled note' },
    content: { type: String, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    collaborators: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true },
)

noteSchema.index({ owner: 1, updatedAt: -1 })
noteSchema.index({ collaborators: 1, updatedAt: -1 })

export const Note = mongoose.model('Note', noteSchema)
