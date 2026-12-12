import { useState, type ReactNode } from "react";

type ExpandableTextProps = {
  text: string;
  limit?: number;
  className?: string;
  buttonClassName?: string;
  renderText?: (text: string) => ReactNode;
};

export function ExpandableText({
  text,
  limit = 280,
  className,
  buttonClassName = "mt-1 text-xs font-semibold text-primary hover:underline",
  renderText,
}: ExpandableTextProps) {
  const [expanded, setExpanded] = useState(false);
  const hasMore = text.length > limit;
  const cutoff = text.lastIndexOf(" ", limit);
  const previewEnd = cutoff > limit * 0.75 ? cutoff : limit;
  const visibleText = expanded || !hasMore
    ? text
    : `${text.slice(0, previewEnd).trimEnd()}…`;

  return (
    <div>
      <p className={className}>{renderText ? renderText(visibleText) : visibleText}</p>
      {hasMore && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(value => !value)}
          className={buttonClassName}
        >
          {expanded ? "Daha az" : "Tümünü gör"}
        </button>
      )}
    </div>
  );
}
