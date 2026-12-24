import { useState } from "react"
import { Trans, useTranslation } from "react-i18next"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { FieldDescription } from "@/components/ui/field"
import { useAuth } from "@/contexts/auth-context"

export function LoginForm() {
  const { t } = useTranslation()
  const { signInWithGoogle } = useAuth()
  const [submitting, setSubmitting] = useState(false)
  const [failed, setFailed] = useState(false)

  async function handleGoogleSignIn() {
    setSubmitting(true)
    setFailed(false)
    try {
      const { error } = await signInWithGoogle()
      setFailed(!!error)
    } catch {
      setFailed(true)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="text-center">
          <h1 className="font-heading text-xl font-medium">
            {t("auth.signIn.title")}
          </h1>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={submitting}
            onClick={handleGoogleSignIn}
          >
            <svg
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
            >
              <path
                d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"
                fill="currentColor"
              />
            </svg>
            {submitting
              ? t("auth.signIn.googleSubmitting")
              : t("auth.signIn.google")}
          </Button>
          {failed && (
            <p role="alert" className="text-sm text-destructive">
              {t("auth.signIn.googleError")}
            </p>
          )}
        </CardContent>
      </Card>
      <FieldDescription className="px-6 text-center">
        <Trans
          i18nKey="auth.legal"
          components={{
            terms: <Link to="/#terms" />,
            privacy: <Link to="/#privacy" />,
          }}
        />
      </FieldDescription>
    </div>
  )
}
