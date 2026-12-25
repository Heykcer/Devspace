export default function ProjectsPage() {
  const tracks = [
    {
      name: "Client Projects",
      path: "projects/clients/",
      desc: "Production deliverables with Core SDLC: discovery, architecture, testing, and deployment.",
    },
    {
      name: "Hackathons",
      path: "projects/hackathons/",
      desc: "Rapid MVP prototypes built under 24–48 hour constraints.",
    },
    {
      name: "Personal Projects",
      path: "projects/personal/",
      desc: "Experiments, open-source tools, and long-term side projects.",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-4">
        <h1 className="text-xl font-semibold text-zinc-950">Projects</h1>
        <p className="text-xs text-zinc-500">Organized by track inside devspace/projects/.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {tracks.map((t) => (
          <div key={t.name} className="rounded-lg border border-zinc-200 bg-white p-4">
            <h2 className="font-semibold text-zinc-950">{t.name}</h2>
            <p className="mt-1 font-mono text-xs text-zinc-500">{t.path}</p>
            <p className="mt-2 text-xs text-zinc-600">{t.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
