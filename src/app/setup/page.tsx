"use client";

import Link from "next/link";
import { useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { SetupDrawer } from "@/components/SetupDrawer";

export default function SetupPage() {
  const [open, setOpen] = useState(true);
  return (
    <main className="mx-auto min-h-screen max-w-lg px-4 py-10">
      <Link href="/" aria-label="AutoLoad home">
        <BrandMark />
      </Link>
      <h1 className="display mt-6 text-4xl">Hevy Developer Setup</h1>
      <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
        Register the live OAuth redirect and webhook URLs, then connect Hevy. Interactive
        Demo stays available without credentials. AutoLoad is an independent Hevy API
        companion.
      </p>
      <button className="btn btn-primary mt-6" onClick={() => setOpen(true)}>
        Show live URLs
      </button>
      <SetupDrawer open={open} onClose={() => setOpen(false)} />
    </main>
  );
}
