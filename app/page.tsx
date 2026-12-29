import Link from 'next/link'
import { MapPin, Clock, ShieldCheck, Heart } from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      {/* Navbar */}
      <header className="sticky top-0 z-50 w-full border-b border-hairline bg-surface">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-2">
            <Heart className="h-6 w-6 text-brand fill-current" />
            <span className="text-xl font-bold text-ink tracking-tight">FoodBridge</span>
          </div>
          <nav className="hidden md:flex gap-6">
            <Link href="#how-it-works" className="text-sm font-medium text-body hover:text-brand transition-colors">How it Works</Link>
            <Link href="#features" className="text-sm font-medium text-body hover:text-brand transition-colors">Features</Link>
            <Link href="/impact" className="text-sm font-medium text-body hover:text-brand transition-colors">Impact</Link>
          </nav>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm font-medium text-body hover:text-ink transition-colors hidden sm:inline-block">Sign In</Link>
            <Link href="/register" className="inline-flex h-9 items-center justify-center rounded-md bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-hover">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-canvas border-b border-hairline py-20 md:py-28">
          <div className="container mx-auto px-4 md:px-6 text-center">
            <p className="mb-6 text-xs font-semibold uppercase tracking-[0.16em] text-brand">
              Turning surplus into sustenance
            </p>
            <h1 className="mx-auto max-w-4xl text-4xl tracking-tight text-ink sm:text-5xl md:text-6xl">
              Don&apos;t let good food <br className="hidden md:block"/>
              <span className="text-brand">go to waste.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-body md:text-lg">
              The intelligent platform connecting restaurants, hotels, and event organizers with verified NGOs to seamlessly redistribute surplus food before it expires.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link href="/register?role=PROVIDER" className="inline-flex h-11 items-center justify-center rounded-md bg-brand px-6 text-sm font-medium text-white transition-colors hover:bg-brand-hover w-full sm:w-auto">
                Donate Surplus Food
              </Link>
              <Link href="/apply-ngo" className="inline-flex h-11 items-center justify-center rounded-md border border-control bg-surface px-6 text-sm font-medium text-ink transition-colors hover:bg-subtle w-full sm:w-auto">
                Join as an NGO
              </Link>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="bg-surface py-20 md:py-24">
          <div className="container mx-auto px-4 md:px-6">
            <div className="mb-14 text-center">
              <h2 className="text-3xl tracking-tight text-ink sm:text-4xl">A considered path from surplus to service</h2>
              <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-body">The platform coordinates each handoff so food reaches nearby communities safely and on time.</p>
            </div>
            <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex flex-col border-t border-hairline pt-5">
                <MapPin className="mb-4 h-5 w-5 text-brand" aria-hidden="true" />
                <h3 className="text-lg font-semibold text-ink">Nearby matching</h3>
                <p className="mt-2 text-sm leading-relaxed text-body">
                  Our geospatial engine instantly matches your surplus food with the nearest verified NGOs that have the capacity and need for it.
                </p>
              </div>
              <div className="flex flex-col border-t border-hairline pt-5">
                <Clock className="mb-4 h-5 w-5 text-ochre" aria-hidden="true" />
                <h3 className="text-lg font-semibold text-ink">Time-aware coordination</h3>
                <p className="mt-2 text-sm leading-relaxed text-body">
                  Real-time urgency tracking ensures critical donations are prioritized and picked up well before they expire.
                </p>
              </div>
              <div className="flex flex-col border-t border-hairline pt-5">
                <ShieldCheck className="mb-4 h-5 w-5 text-brand" aria-hidden="true" />
                <h3 className="text-lg font-semibold text-ink">Verified and safe</h3>
                <p className="mt-2 text-sm leading-relaxed text-body">
                  Mandatory safety checklists, allergen tracking, and rigorous NGO verification ensure food is handled safely.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="border-y border-hairline bg-subtle py-14 md:py-16">
          <div className="container mx-auto flex flex-col gap-5 px-4 md:flex-row md:items-center md:justify-between md:px-6">
            <div>
              <h2 className="text-2xl tracking-tight text-ink">Make the next handoff count.</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-body">See current community impact or connect your organization to the redistribution network.</p>
            </div>
            <Link href="/impact" className="inline-flex h-10 shrink-0 items-center justify-center rounded-md border border-control bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-canvas">
              View community impact
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-hairline bg-canvas py-8">
        <div className="container mx-auto px-4 md:px-6 flex flex-col md:flex-row items-center justify-between">
          <div className="flex items-center gap-2 mb-4 md:mb-0">
            <Heart className="h-5 w-5 text-brand fill-current" />
            <span className="font-semibold text-ink">FoodBridge</span>
          </div>
          <p className="text-sm text-muted-ink">© 2026 FoodBridge. All rights reserved.</p>
        </div>
      </div>

    </div>

    {/* Bottom Bar */}
    <div className="mt-14 border-t border-gray-800 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
      <p className="text-sm text-gray-500 text-center">
        © {new Date().getFullYear()} FoodBridge. All rights reserved.
      </p>

      <p className="text-sm text-gray-500">
        Built with <Heart className="inline h-4 w-4 text-green-500 fill-current" /> for a better tomorrow.
      </p>
    </div>
  </div>
</footer>

    </div>
  )
}
