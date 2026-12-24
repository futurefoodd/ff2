import type { Request, Response } from "express"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { optionalAuth } from "../src/middleware/auth.js"

const getUser = vi.hoisted(() => vi.fn())
vi.mock("../src/client/supabaseClient.js", () => ({
  supabase: { auth: { getUser } },
}))

async function authenticate(header?: string) {
  const req = { get: (name: string) => name === "authorization" ? header : undefined } as unknown as Request
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn() }
  const next = vi.fn()
  await optionalAuth(req, res as unknown as Response, next)
  return { user: req.user, res, next }
}

describe("optional authentication", () => {
  beforeEach(() => { getUser.mockReset() })

  it("allows guests without contacting Supabase", async () => {
    const { user, next } = await authenticate()
    expect(user).toBeUndefined()
    expect(getUser).not.toHaveBeenCalled()
    expect(next).toHaveBeenCalledOnce()
  })

  it("attaches only the verified user ID and email", async () => {
    const buyer = { id: "buyer", email: "buyer@example.invalid" }
    getUser.mockResolvedValue({ data: { user: { ...buyer, role: "authenticated" } }, error: null })
    const { user, next } = await authenticate("Bearer test-token")
    expect(getUser).toHaveBeenCalledWith("test-token")
    expect(user).toEqual(buyer)
    expect(next).toHaveBeenCalledOnce()
  })

  it.each(["", "Basic test", "Bearer", "Bearer two tokens"])("rejects malformed authorization %j", async header => {
    const { res, next } = await authenticate(header)
    expect(getUser).not.toHaveBeenCalled()
    expect(res.status).toHaveBeenCalledWith(401)
    expect(next).not.toHaveBeenCalled()
  })

  it("does not downgrade an expired session to a guest", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: { status: 401 } })
    const { res, next } = await authenticate("Bearer expired")
    expect(res.status).toHaveBeenCalledWith(401)
    expect(next).not.toHaveBeenCalled()
  })

  it("stops checkout when verification is unavailable", async () => {
    getUser.mockRejectedValue(new Error("network error"))
    const { res, next } = await authenticate("Bearer test-token")
    expect(res.status).toHaveBeenCalledWith(503)
    expect(next).not.toHaveBeenCalled()
  })
})
