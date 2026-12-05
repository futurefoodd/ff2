export function GutBrainAxisProbioticsPage() {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <main className="mx-auto max-w-3xl px-6 py-14 lg:py-20">
        <article>
          <p className="text-sm font-semibold tracking-wide text-primary uppercase">
            Future Foods
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Fruit Chews
          </h1>

          <div className="mt-8 space-y-5 text-base leading-7 text-muted-foreground">
            <p>
              Future Foods Fruit Chews are soft, chewy treats with a fruity
              taste and a playful shape. They are made for simple enjoyment at
              snack time.
            </p>
            <img
              src="/fruit_chews_product_set.png"
              alt="Future Foods fruit chews jar and carton"
              className="mx-auto max-h-[34rem] w-full rounded-3xl object-contain"
              loading="lazy"
            />

            <section>
              <h2 className="mb-3 text-xl font-semibold text-foreground">
                A soft, chewy bite
              </h2>
              <p>
                Each chew has a smooth texture and a small, easy-to-enjoy
                shape. The simple pack design keeps the focus on the treat
                inside.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-xl font-semibold text-foreground">
                Fruit-forward flavour
              </h2>
              <p>
                Fruit-inspired flavour and bright colours make these chews a
                cheerful addition to an everyday snack break.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-xl font-semibold text-foreground">
                From our food story
              </h2>
              <p>
                Future Foods celebrates familiar ingredients, thoughtful
                preparation, and the pleasure of a sweet, fruity bite. Explore
                the product range to see the current pack and product details.
              </p>
            </section>
          </div>
        </article>
      </main>
    </div>
  )
}
