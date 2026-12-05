const foodStories = [
  {
    src: "/fruit_chews_product_set.png",
    alt: "Future Foods Fruit Chews jar and carton",
    title: "Fruit Chews",
    description:
      "Soft, fruity bites with a smooth, chewy texture for everyday snacking.",
  },
  // {
  //   src: "/landing_image_4_food_v4.webp",
  //   alt: "Future Foods growers and harvest photographs",
  //   title: "From Farm to Table",
  //   description:
  //     "A glimpse of the growers, harvests, and food stories behind Future Foods.",
  // },
]

export function DualTherapyPage() {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <main className="mx-auto max-w-6xl px-6 py-14 lg:py-20">
        <header className="max-w-2xl">
          <p className="text-sm font-semibold tracking-wide text-primary uppercase">
            Future Foods
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Our Food Story
          </h1>
          <p className="mt-4 leading-7 text-muted-foreground">
            Discover our fruit chews and take a look at the farms and harvests
            that inspire our food journey.
          </p>
        </header>

        <section
          className="mt-10 grid items-start gap-6 md:grid-cols-2"
          aria-label="Future Foods product and farm stories"
        >
          {foodStories.map((story) => (
            <article
              key={story.src}
              className="overflow-hidden rounded-3xl border bg-card"
            >
              <img
                src={story.src}
                alt={story.alt}
                className="aspect-[4/3] h-auto w-full object-contain"
                loading="lazy"
              />
              <div className="p-6">
                <h2 className="text-xl font-semibold">{story.title}</h2>
                <p className="mt-2 leading-6 text-muted-foreground">
                  {story.description}
                </p>
              </div>
            </article>
          ))}
        </section>
      </main>
    </div>
  )
}
