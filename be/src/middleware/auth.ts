import type { RequestHandler } from "express"
import { supabase } from "../client/supabaseClient.js"

export const getAuth: RequestHandler = async (req, res, next) => {
  const header = req.get("authorization") ?? ""

  const token = /^Bearer (\S+)$/i.exec(header)?.[1]
  const unauthorized = { error: "Your session has expired. Please sign in again." }
  if (!token) {
    res.status(401).json(unauthorized)
    return
  }

  try {
    const { data: session, error } = await supabase.auth.getUser(token)
    if (error && (error.status === 0 || (error.status ?? 0) >= 500)) throw error
    if (error || !session.user) {
      res.status(401).json(unauthorized)
      return
    }
    req.user = { id: session.user.id, email: session.user.email }
  } catch {
    res.status(503).json({ error: "Unable to verify your session. Please try again." })
    return
  }
  next()
}

export const optionalAuth: RequestHandler = (req, res, next) => {
  if (req.get("authorization") === undefined) return next()
  return getAuth(req, res, next)
}
