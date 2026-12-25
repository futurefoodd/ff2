import { Mail, Phone } from "lucide-react"
import { Link, Outlet } from "react-router-dom"
import { Toaster } from "sonner"

import { CookieConsent } from "@/components/cookie-consent"
import { DocumentTranslations } from "@/components/document-translations"
import { FeaturedProduct } from "@/components/featured-product"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel"

const heroSlides = [
  {
    image: "/landing_image_1_snack_v5.webp",
    alt: "Future Foods fruit chews jar and snack carton",
  },
  {
    image: "/landing_image_2_snack_v5.webp",
    alt: "Future Foods fruit chews carton",
  },
  {
    image: "/landing_image_3_snack_v5.webp",
    alt: "Future Foods fruit chews jar held in hand",
  },
  {
    image: "/landing_image_4_snack_v5.webp",
    alt: "Future Foods local farm and harvest photographs",
  },
]

const announcements = [
  {
    image: "/fruit_chews_product_set.png",
    alt: "Fruit chews jar and carton",
    title: "Fruit Chews",
    description: "Soft, fruity bites for everyday snacking.",
    to: "/gut-brain-axis-probiotics",
  },
]

const faqs = [
  {
    question: "What are Future Foods Fruit Chews?",
    answer:
      "They are soft, chewy fruit treats made for enjoying as a snack.",
  },
  {
    question: "What do they taste like?",
    answer:
      "They have a fruity flavour and a soft, chewy texture.",
  },
  {
    question: "How should I store them?",
    answer:
      "Keep the pack closed and store it in a cool, dry place away from direct sunlight.",
  },
  {
    question: "Where are Future Foods Fruit Chews made?",
    answer:
      "Future Foods Fruit Chews are made in Malaysia.",
  },
]

export function HomePage() {
  return (
    <div className="min-h-svh bg-background">
      <main>
        <section
          id="home"
          aria-label="Featured highlights"
          className="border-b bg-muted/30 md:px-6 md:py-12 lg:px-12"
        >
          <Carousel opts={{ loop: true }} className="mx-auto max-w-7xl">
            <CarouselContent className="-ml-4">
              {heroSlides.map((slide, index) => (
                <CarouselItem key={slide.image} className="pl-4 md:py-4">
                  <Card className="aspect-[1366/768] w-full gap-0 rounded-3xl border border-border/60 py-0 shadow-lg md:aspect-auto">
                    <img
                      src={slide.image}
                      alt={slide.alt}
                      width={1366}
                      height={768}
                      loading={index === 0 ? "eager" : "lazy"}
                      fetchPriority={index === 0 ? "high" : "auto"}
                      className="block h-full w-full object-contain md:h-auto"
                    />
                  </Card>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="left-3 border-background bg-background/90 shadow-sm md:left-5" />
            <CarouselNext className="right-3 border-background bg-background/90 shadow-sm md:right-5" />
          </Carousel>
        </section>

        <FeaturedProduct />

        <section className="bg-muted/50 py-20">
          <div className="mx-auto max-w-7xl px-6 lg:px-12">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm font-semibold tracking-wide text-primary uppercase">
                  What’s new
                </p>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight">
                  Announcements
                </h2>
              </div>
            </div>
            <Carousel opts={{ align: "start" }}>
              <CarouselContent>
                {announcements.map((announcement) => (
                  <CarouselItem
                    key={announcement.title}
                    className="md:basis-1/2 lg:basis-1/3"
                  >
                    <Link
                      to={announcement.to}
                      aria-label={`Read more about ${announcement.title}`}
                      className="block h-full"
                    >
                      <Card className="h-96 rounded-3xl py-0 transition-shadow hover:shadow-lg">
                        <div className="block h-44 shrink-0 overflow-hidden">
                          <img
                            src={announcement.image}
                            alt={announcement.alt}
                            loading="lazy"
                            className="h-full w-full bg-muted object-cover"
                          />
                        </div>
                        <CardHeader>
                          <CardTitle>{announcement.title}</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <CardDescription className="leading-6">
                            {announcement.description}
                          </CardDescription>
                        </CardContent>
                      </Card>
                    </Link>
                  </CarouselItem>
                ))}
              </CarouselContent>
              <div className="mt-6 flex justify-end gap-2">
                <CarouselPrevious className="static m-0" />
                <CarouselNext className="static m-0" />
              </div>
            </Carousel>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-6 py-20 lg:px-12">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wide text-primary uppercase">
              A little fruit in every bite
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">
              Soft, chewy, fruit-forward treats
            </h2>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              {
                title: "Fruity flavour",
                description:
                  "A bright, fruit-forward taste in a small, easy-to-enjoy chew.",
              },
              {
                title: "Soft and chewy",
                description:
                  "A smooth, tender texture makes each bite feel like a little treat.",
              },
              {
                title: "Made for snack time",
                description:
                  "Enjoy a few fruit chews whenever you want something sweet and fruity.",
              },
            ].map((claim, index) => (
              <Card key={claim.title} className="h-96 rounded-3xl shadow-sm">
                <CardHeader>
                  <span className="text-sm font-semibold text-primary">
                    0{index + 1}
                  </span>
                  <CardTitle className="mt-1 text-lg">{claim.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="leading-6">
                    {claim.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="bg-background py-20 text-foreground">
          <div className="mx-auto max-w-7xl px-6 lg:px-12">
            <div className="mb-10">
              <p className="text-sm font-semibold tracking-wide text-primary uppercase">
                Fruit Chews
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight">
                A small, fruity moment in your day
              </h2>
              <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">
                Soft fruit chews bring a sweet taste and a playful shape to
                everyday snacking. Keep a pack handy for a simple fruity treat.
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-10 px-6 py-20 lg:grid-cols-[0.8fr_1.2fr] lg:px-12">
          <div>
            <p className="text-sm font-semibold tracking-wide text-primary uppercase">
              FAQ
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">
              Questions, answered
            </h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              Everything you need to know before getting started.
            </p>
          </div>
          <Accordion>
            {faqs.map((faq, index) => (
              <AccordionItem key={faq.question} value={`faq-${index}`}>
                <AccordionTrigger>{faq.question}</AccordionTrigger>
                <AccordionContent>{faq.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </main>

      <footer className="border-t bg-muted/40">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 md:grid-cols-[1.4fr_1fr_1fr] lg:px-12">
          <div>
            <Link to="/#home" className="flex items-center gap-2.5">
              <img
                src="/ff_icon.png"
                alt="Future Foods logo"
                className="size-9 rounded-md object-cover"
              />
            </Link>
            <p className="mt-4 max-w-sm leading-6 text-muted-foreground">
              Future Foods makes soft, fruity chews for everyday snacking.
            </p>
          </div>
          <div>
            <h2 className="font-semibold">Company</h2>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              <li>
                <Link className="hover:text-foreground" to="/#terms">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link className="hover:text-foreground" to="/#refund">
                  Refund Policy
                </Link>
              </li>
              <li>
                <Link className="hover:text-foreground" to="/#privacy">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  className="font-medium text-primary hover:underline"
                  to="/#consultation"
                >
                  Request for Consultation
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="font-semibold">Contact</h2>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              <li>
                <a
                  className="flex items-center gap-2 hover:text-foreground"
                  href="mailto:hello@company.example"
                >
                  <Mail className="size-4" />
                  consult@futurefoods.com.my
                </a>
              </li>
              <li>
                <a
                  className="flex items-center gap-2 hover:text-foreground"
                  href="tel:+60312345678"
                >
                  <Phone className="size-4" />
                  +60 102202574
                </a>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  )
}

export function App() {
  return (
    <>
      <DocumentTranslations />
      <Outlet />
      <CookieConsent />
      <Toaster position="top-center" richColors />
    </>
  )
}

export default App
