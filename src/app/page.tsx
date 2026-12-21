"use client";

import Link from "next/link";
import { useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { SetupDrawer } from "@/components/SetupDrawer";

export default function HomePage() {
  const [setupOpen, setSetupOpen] = useState(false);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 pb-10 pt-6">
      <header className="mb-10 flex items-center justify-between">
        <BrandMark />
        <button className="btn btn-ghost min-h-10 px-4 text-sm" onClick={() => setSetupOpen(true)}>
          Developer setup
        </button>
      </header>

      <section className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
        <div>
          <p className="chip mb-4 bg-[rgba(59,130,246,0.16)] text-[var(--sky)]">
            Independent Hevy companion · Utility
          </p>
          <h1 className="display text-6xl leading-[0.9] sm:text-7xl">
            Progressive
            <br />
            Overload for Hevy
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-[var(--muted)]">
            Set your Training 1RM and target intensity ramp. AutoLoad pre-calculates
            every set, rep, and bar weight, then advances your rolling Hevy routine
            after each session.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href="/demo" className="btn btn-primary px-6">
              Try Interactive Demo
            </Link>
            <a href="/api/auth/hevy" className="btn btn-soft px-6">
              Connect Hevy
            </a>
          </div>
          <p className="mt-3 text-sm text-[var(--muted)]">
            Demo is preloaded with sample strength lifts. No OAuth required.
          </p>
        </div>

        <div className="card p-5">
          <p className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
            This week on the bar
          </p>
          <p className="display tabular mt-2 text-5xl">210 lb</p>
          <p className="mt-1 text-sm text-[var(--muted)]">Squat · 4×6 · RI 82% · 69.7% 1RM</p>
          <div className="mt-5 grid grid-cols-3 gap-2 text-center">
            <Stat label="Week 1" value="210" />
            <Stat label="Week 2" value="215" />
            <Stat label="Week 3" value="230" />
          </div>
          <p className="mt-4 text-xs leading-5 text-[var(--muted)]">
            Phased undulating periodization: % of 1RM = Rep Max % × Relative Intensity.
          </p>
        </div>
      </section>

      <section className="mt-12 grid gap-3 sm:grid-cols-3">
        <Feature
          title="Phased intensity ramp"
          body="Relative Intensity plus Prilepin volume zones turn a Training 1RM into this week’s working sets."
        />
        <Feature
          title="Rolling Hevy routine"
          body="One combined routine or split workout days stay current. Accessories are optional. Pounds and kilograms convert cleanly for the API."
        />
        <Feature
          title="Webhook auto-advance"
          body="Save the workout in Hevy. Next week’s targets land before you walk back in."
        />
      </section>

      <p className="mt-10 text-xs leading-5 text-[var(--muted)]">
        AutoLoad is an independent companion built on the Hevy API. It is not affiliated
        with Hevy.
      </p>

      <SetupDrawer open={setupOpen} onClose={() => setSetupOpen(false)} />
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[var(--bg-soft)] px-2 py-3">
      <p className="text-[10px] uppercase tracking-wider text-[var(--muted)]">{label}</p>
      <p className="display tabular text-2xl">{value}</p>
    </div>
  );
}

function Feature({ title, body }: { title: string; body: string }) {
  return (
    <div className="card p-4">
      <h2 className="display text-2xl">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{body}</p>
    </div>
  );
}
