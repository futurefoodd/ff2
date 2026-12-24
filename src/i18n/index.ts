import i18n from "i18next"
import { initReactI18next } from "react-i18next"

import ms from "./locales/ms.json"
import zh from "./locales/zh.json"

const supportedLanguages = ["en", "ms", "zh"] as const
type SupportedLanguage = (typeof supportedLanguages)[number]

const en = {
  app: { language: "Language" },
  navigation: {
    company: "Future Foods",
    primary: "Primary navigation",
    menu: "Menu",
    openMenu: "Open navigation menu",
    signIn: "Sign in",
    home: "Home",
    products: "Products",
    doctorsForum: "Doctors forum",
    dietetics: "Food & Farm",
    upskill: "Food Stories",
    tour: "Tour",
  },
  auth: {
    returnHome: "Return to Future Foods home",
    legal:
      "By continuing, you agree to our <terms>Terms of Service</terms> and <privacy>Privacy Policy</privacy>.",
    signIn: {
      title: "Sign in",
      googleSubmitting: "Connecting to Google…",
      googleError: "We couldn’t start Google sign-in. Please try again.",
      google: "Sign in with Google",
    },
  },
}

function getInitialLanguage(): SupportedLanguage {
  const storedLanguage = window.localStorage.getItem("language")
  if (
    storedLanguage &&
    supportedLanguages.includes(storedLanguage as SupportedLanguage)
  ) {
    return storedLanguage as SupportedLanguage
  }

  const browserLanguage = window.navigator.language.split("-")[0]
  return supportedLanguages.includes(browserLanguage as SupportedLanguage)
    ? (browserLanguage as SupportedLanguage)
    : "en"
}

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ms: { translation: ms },
    zh: { translation: zh },
  },
  lng: getInitialLanguage(),
  fallbackLng: "en",
  supportedLngs: supportedLanguages,
  interpolation: { escapeValue: false },
  returnNull: false,
})

i18n.on("languageChanged", (language) => {
  window.localStorage.setItem("language", language)
})

export default i18n
