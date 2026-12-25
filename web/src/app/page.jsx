import Link from "next/link";
import { MODULE_REGISTRY } from "@/core/registry.js";

export default function HomePage() {
  const cards = MODULE_REGISTRY.filter((m) => m.id !== "overview");

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">DevSpace Workspace</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Team hub for ICPC/IICPC preparation, project documentation, research papers, planning, and typing practice.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <Link
            key={c.id}
            href={c.href}
            className="rounded-lg border border-zinc-200 bg-white p-4 transition-colors hover:border-zinc-400"
          >
            <div className="font-semibold text-zinc-950">{c.label}</div>
            <div className="mt-1 font-mono text-xs text-zinc-500">{c.href}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
