import { Router } from 'express'
import { requireAuth, signToken } from '../middleware/auth.js'
import { User } from '../models/User.js'

const router = Router()

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, and password are required' })
  }

  const existing = await User.findOne({ email })
  if (existing) return res.status(409).json({ message: 'An account with that email already exists' })

  const user = await User.create({ name, email, password })
  res.status(201).json({ token: signToken(user), user })
})

router.post('/login', async (req, res) => {
  const { email, password } = req.body
  const user = await User.findOne({ email })

  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' })
  }

  res.json({ token: signToken(user), user })
})

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user })
})

export default router
