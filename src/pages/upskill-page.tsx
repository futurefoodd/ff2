export function UpskillPage() {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <main className="mx-auto max-w-5xl px-6 py-14 lg:py-20">
        <header className="max-w-2xl">
          <p className="text-sm font-semibold tracking-wide text-primary uppercase">
            Food stories
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            A closer look at Future Foods
          </h1>
          <p className="mt-4 leading-7 text-muted-foreground">
            Explore our fruit chews, the flavours that inspire them, and the
            farms and harvests featured in our food story.
          </p>
        </header>

        <section className="mt-10 grid gap-6 sm:grid-cols-2">
          <article className="overflow-hidden rounded-3xl border bg-card">
            <img
              src="/fruit_chews_product_set.png"
              alt="Future Foods fruit chews jar and carton"
              className="aspect-[4/3] w-full object-contain"
              loading="lazy"
            />
            <div className="p-6">
              <h2 className="text-xl font-semibold">Fruit Chews</h2>
              <p className="mt-2 leading-6 text-muted-foreground">
                Soft, fruity bites with a smooth, chewy texture.
              </p>
            </div>
          </article>
          <article className="overflow-hidden rounded-3xl border bg-card">
            <img
              src="/landing_image_4_food_v4.webp"
              alt="Growers and harvest featured in the Future Foods farm story"
              className="aspect-[4/3] w-full object-cover"
              loading="lazy"
            />
            <div className="p-6">
              <h2 className="text-xl font-semibold">From Farm to Table</h2>
              <p className="mt-2 leading-6 text-muted-foreground">
                Meet the farms, people, and harvests behind our food journey.
              </p>
            </div>
          </article>
        </section>
      </main>
    </div>
  )
}
