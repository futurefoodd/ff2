import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { afterEach, describe, expect, it, vi } from "vitest"

import { AuthProvider } from "@/contexts/auth"
import "@/i18n"
import { SignInPage } from "./sign-in-page"

const signInWithOAuth = vi.hoisted(() => vi.fn())
vi.mock("@/lib/supabase", () => ({
  supabase: {
    client: {
      auth: {
        onAuthStateChange: () => ({
          data: { subscription: { unsubscribe: vi.fn() } },
        }),
        getSession: async () => ({ data: { session: null }, error: null }),
        signInWithOAuth,
      },
    },
  },
}))

afterEach(() => {
  cleanup()
  signInWithOAuth.mockReset()
})

function renderSignInPage() {
  render(
    <MemoryRouter>
      <AuthProvider>
        <SignInPage />
      </AuthProvider>
    </MemoryRouter>
  )
}

describe("sign in", () => {
  it("offers only Google and starts OAuth with the application origin", async () => {
    signInWithOAuth.mockResolvedValue({ error: null })
    renderSignInPage()

    const button = await screen.findByRole("button", {
      name: "Sign in with Google",
    })
    expect(screen.getAllByRole("button")).toEqual([button])
    expect(screen.queryByLabelText(/email|password/i)).toBeNull()
    expect(
      screen.queryByRole("link", { name: /sign up|create account/i })
    ).toBeNull()
    fireEvent.click(button)

    expect(signInWithOAuth).toHaveBeenCalledExactlyOnceWith({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
        queryParams: { prompt: "select_account" },
      },
    })
  })

  it("shows an error and lets the shopper retry if Google sign-in fails to start", async () => {
    signInWithOAuth.mockRejectedValueOnce(new Error("Could not connect"))
    renderSignInPage()

    fireEvent.click(
      await screen.findByRole("button", { name: "Sign in with Google" })
    )

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Please try again"
    )
    expect(
      screen.getByRole("button", { name: "Sign in with Google" })
    ).toBeEnabled()
  })
})
