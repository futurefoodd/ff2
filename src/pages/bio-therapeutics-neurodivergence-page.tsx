export function BioTherapeuticsNeurodivergencePage() {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <main className="mx-auto max-w-3xl px-6 py-14 lg:py-20">
        <article>
          <p className="text-sm font-semibold tracking-wide text-primary uppercase">
            Food &amp; Family
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Making room for joyful food moments
          </h1>

          <div className="mt-8 space-y-5 text-base leading-7 text-muted-foreground">
            <p>
              Food is part of everyday family life: shared meals, familiar
              flavours, and small snacks enjoyed together. Future Foods takes a
              food-first approach, keeping the focus on taste, texture, and
              simple enjoyment.
            </p>
            <p>
              Preferences differ from person to person. A bright colour, a
              soft bite, or a familiar flavour can make trying a new snack feel
              more inviting. We believe food stories are best shared with
              curiosity and respect for individual tastes.
            </p>

            <section>
              <h2 className="mb-3 text-xl font-semibold text-foreground">
                Everyday food routines
              </h2>
              <p>
                Families build their own rhythms around meals and snacks. Keep
                choices comfortable, offer variety, and make space for the
                foods each person enjoys.
              </p>
            </section>

            <section>
              <h2 className="mb-3 text-xl font-semibold text-foreground">
                Flavour and texture
              </h2>
              <p>
                Future Foods Fruit Chews are soft, chewy, and fruit-forward.
                Their small shape and colourful appearance make them a playful
                option for a sweet snack moment.
              </p>
              <img
                src="/product_box_food_edit.png"
                alt="Future Foods fruit chews carton"
                className="mx-auto mt-6 max-h-[32rem] w-full rounded-3xl object-contain"
                loading="lazy"
              />
            </section>

            <section>
              <h2 className="mb-3 text-xl font-semibold text-foreground">
                Sharing our food story
              </h2>
              <p>
                We enjoy sharing the people, places, and ingredients that
                inspire our products. Explore the farm photographs and product
                pages for a closer look at Future Foods.
              </p>
            </section>
          </div>
        </article>
      </main>
    </div>
  )
}
