"use client";

import { useEffect, useState } from "react";

interface SetupInfo {
  origin: string;
  oauthConfigured: boolean;
  redirectUri: string;
  webhookUrl: string;
  scopes: string[];
}

export function SetupDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [info, setInfo] = useState<SetupInfo | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    fetch("/api/setup")
      .then((res) => res.json())
      .then(setInfo)
      .catch(() => setInfo(null));
  }, [open]);

  if (!open) return null;

  async function copy(label: string, value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(label);
    setTimeout(() => setCopied(null), 1500);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-6">
      <button className="absolute inset-0" aria-label="Close setup" onClick={onClose} />
      <div className="card relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-b-none p-5 sm:rounded-[1.25rem]">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--muted)]">
              Hevy Developer Setup
            </p>
            <h2 className="display mt-1 text-3xl">Copy-paste app registration</h2>
          </div>
          <button className="btn btn-ghost min-h-10 px-3" onClick={onClose}>
            Close
          </button>
        </div>
        <p className="mb-4 text-sm leading-6 text-[var(--muted)]">
          Create an OAuth app at developers.hevy.com, then paste these live URLs.
          AutoLoad is an independent Hevy API companion. Demo Mode works before credentials are added.
        </p>
        <StatusPill ok={Boolean(info?.oauthConfigured)} />
        <CopyRow
          label="OAuth Redirect URI"
          value={info?.redirectUri ?? "Loading…"}
          copied={copied === "redirect"}
          onCopy={() => info && copy("redirect", info.redirectUri)}
        />
        <CopyRow
          label="Webhook URL"
          value={info?.webhookUrl ?? "Loading…"}
          copied={copied === "webhook"}
          onCopy={() => info && copy("webhook", info.webhookUrl)}
        />
        <div className="mt-4">
          <p className="mb-2 text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
            Scopes
          </p>
          <div className="flex flex-wrap gap-2">
            {(info?.scopes ?? []).map((scope) => (
              <span key={scope} className="chip bg-[var(--bg-soft)] text-[var(--muted)]">
                {scope}
              </span>
            ))}
          </div>
        </div>
        <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm leading-6 text-[var(--muted)]">
          <li>Register the redirect URI and webhook URL exactly as shown.</li>
          <li>Set HEVY_CLIENT_ID and HEVY_CLIENT_SECRET on the server.</li>
          <li>Connect Hevy. Access tokens last 1 hour; refresh tokens are single-use.</li>
        </ol>
      </div>
    </div>
  );
}

function StatusPill({ ok }: { ok: boolean }) {
  return (
    <div
      className={`mb-4 rounded-2xl px-3 py-2 text-sm ${
        ok
          ? "bg-[rgba(52,211,153,0.12)] text-[var(--green)]"
          : "bg-[rgba(251,191,36,0.12)] text-[var(--amber)]"
      }`}
    >
      {ok
        ? "OAuth credentials are configured on this server."
        : "OAuth credentials are not set yet. Use Interactive Demo, then add keys."}
    </div>
  );
}

function CopyRow({
  label,
  value,
  copied,
  onCopy,
}: {
  label: string;
  value: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="mb-3">
      <p className="mb-1 text-xs uppercase tracking-[0.16em] text-[var(--muted)]">{label}</p>
      <div className="flex gap-2">
        <code className="field break-all text-xs leading-6">{value}</code>
        <button className="btn btn-soft min-h-11 min-w-[4.75rem] px-3 text-sm" onClick={onCopy}>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}
