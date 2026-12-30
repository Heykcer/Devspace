"use client";

import { InlinePreview } from "@/modules/workspace/InlineEditor.jsx";
import { Diagram } from "@/modules/workspace/KnowledgeTools.jsx";

export default function BlockPreviewItem({ block, numberIndex, canToggleTodo = false, busy = false, onToggleTodo }) {
  if (block.type === "divider") {
    return <hr className="my-3 border-t border-line" />;
  }
  if (block.type === "heading") {
    return (
      <h3 className="mt-3 text-xl font-bold tracking-tight">
        <InlinePreview text={block.text} />
      </h3>
    );
  }
  if (block.type === "subheading") {
    return (
      <h4 className="mt-2 text-base font-semibold">
        <InlinePreview text={block.text} />
      </h4>
    );
  }
  if (block.type === "bullet") {
    return (
      <div className="flex items-start gap-2.5 pl-1 text-sm leading-relaxed">
        <span className="mt-0.5 font-bold text-primary">•</span>
        <div className="min-w-0 flex-1">
          <InlinePreview text={block.text} />
        </div>
      </div>
    );
  }
  if (block.type === "number") {
    return (
      <div className="flex items-start gap-2 pl-1 text-sm leading-relaxed">
        <span className="font-mono text-xs font-bold text-muted">{numberIndex}.</span>
        <div className="min-w-0 flex-1">
          <InlinePreview text={block.text} />
        </div>
      </div>
    );
  }
  if (block.type === "todo") {
    return (
      <div className="flex items-start gap-2.5 text-sm leading-relaxed">
        <input
          type="checkbox"
          disabled={busy || !canToggleTodo}
          checked={Boolean(block.checked)}
          onChange={(e) => onToggleTodo?.(block.id, e.target.checked)}
          className="mt-1 h-4 w-4 accent-primary disabled:cursor-not-allowed"
        />
        <div className={`min-w-0 flex-1 ${block.checked ? "line-through text-muted" : ""}`}>
          <InlinePreview text={block.text} />
        </div>
      </div>
    );
  }
  if (block.type === "quote") {
    return (
      <blockquote className="border-l-3 border-primary pl-3.5 text-sm italic text-muted">
        <InlinePreview text={block.text} />
      </blockquote>
    );
  }
  if (block.type === "callout") {
    return (
      <div className="flex items-start gap-2.5 rounded-lg border border-line bg-soft px-3.5 py-2.5 text-sm">
        <span className="font-mono text-xs text-primary">◈</span>
        <div className="min-w-0 flex-1">
          <InlinePreview text={block.text} />
        </div>
      </div>
    );
  }
  if (block.type === "code") {
    return (
      <pre className="overflow-x-auto rounded-lg border border-line bg-soft px-3.5 py-2.5 font-mono text-xs">
        <code>{block.text}</code>
      </pre>
    );
  }
  if (block.type === "mermaid") {
    return <Diagram source={block.text} />;
  }
  if (block.type === "equation") {
    return (
      <pre className="overflow-x-auto rounded-lg bg-soft px-3 py-2 text-center font-mono text-xs">
        {block.text}
      </pre>
    );
  }
  if (block.type === "toggle") {
    return (
      <details className="rounded-lg bg-soft/60 px-3 py-2 text-sm">
        <summary className="cursor-pointer font-medium">
          <InlinePreview text={block.text.split("\n")[0] || "Toggle"} />
        </summary>
        {block.text.includes("\n") && (
          <div className="mt-1.5 pl-4 text-muted">
            <InlinePreview text={block.text.split("\n").slice(1).join("\n")} />
          </div>
        )}
      </details>
    );
  }
  return (
    <div className="text-sm leading-relaxed">
      <InlinePreview text={block.text} />
    </div>
  );
}
