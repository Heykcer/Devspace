// Central route & module registry for plug-and-play navigation

export const MODULE_REGISTRY = [
  { id: "overview", label: "Domain", aliases: "overview dashboard home", href: "/" },
  { id: "competitions", label: "Arena", href: "/competitions" },
  { id: "code-lab", label: "Code lab", href: "/code-lab" },
  { id: "training", label: "Contest training", href: "/training" },
  { id: "security", label: "Account security", href: "/account-security" },
  { id: "learn", label: "Academy", aliases: "learn dojo lessons", href: "/learn" },
  { id: "docs", label: "Workspace", href: "/docs" },
  { id: "research", label: "Research", href: "/research" },
  { id: "teams", label: "Guilds", aliases: "teams groups college", href: "/teams" },
  { id: "planner", label: "Planner", aliases: "missions tasks calendar", href: "/planner" },
  { id: "typing", label: "Typing", href: "/typing" },
  { id: "projects", label: "Engineering", aliases: "projects forge", href: "/projects" },
];
