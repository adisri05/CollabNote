import http from 'node:http'
import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import helmet from 'helmet'
import mongoose from 'mongoose'
import morgan from 'morgan'
import { Server } from 'socket.io'
import authRoutes from './routes/auth.js'
import noteRoutes from './routes/notes.js'
import { registerNoteSocket } from './socket/notes.js'

dotenv.config()

const app = express()
const server = http.createServer(app)
const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173'

const io = new Server(server, {
  cors: {
    origin: clientOrigin,
    credentials: true,
  },
})

app.use(helmet())
app.use(cors({ origin: clientOrigin, credentials: true }))
app.use(express.json({ limit: '1mb' }))
app.use(morgan('dev'))

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'collabnote-api' })
})
app.use('/api/auth', authRoutes)
app.use('/api/notes', noteRoutes)

registerNoteSocket(io)

const port = process.env.PORT || 4000
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/collabnote'

console.log(`Connecting to MongoDB at ${mongoUri}`)

mongoose
  .connect(mongoUri, { serverSelectionTimeoutMS: 5000 })
  .then(() => {
    console.log('MongoDB connected')
    server.listen(port, () => {
      console.log(`CollabNote API listening on http://localhost:${port}`)
    })
  })
  .catch((error) => {
    console.error('MongoDB connection failed:', error.message)
    process.exit(1)
  })
