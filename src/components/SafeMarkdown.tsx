// src/components/SafeMarkdown.tsx
//
// This is the ONLY place untrusted streamed content is rendered. The pipeline:
//
//   markdown string -> remark (markdown -> MDAST) -> remark-gfm (tables etc.)
//   -> rehype (MDAST -> HAST) -> rehype-raw (parses any *raw HTML* embedded
//   in the markdown into HAST nodes too, instead of ignoring it as text)
//   -> rehype-sanitize (walks the HAST tree and DROPS anything not on the
//      allowlist below: <script> entirely, all on* event handler attributes,
//      javascript:/data: URLs, etc.) -> React elements.
//
// Why rehype-raw AND rehype-sanitize together, and in that order: rehype-raw
// is what lets the <img onerror=...> and <script> in the mock's payload even
// become part of the tree in the first place (otherwise they'd just be
// escaped text, which is "safe" but also not what "render it as markdown"
// implies — we want real HTML support, just sanitized). rehype-sanitize
// running AFTER is what strips the dangerous parts. Sanitizing before
// rehype-raw would do nothing, since there'd be no HTML nodes yet to sanitize.
//
// No dangerouslySetInnerHTML anywhere in this file or its dependents.
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import type { Schema } from "hast-util-sanitize";

// Start from the library's default (github-flavored) schema, then make it
// explicitly stricter for our case: no script/iframe/style at all (defense
// in depth even though rehype-raw's parser mostly won't hand rehype-sanitize
// a <script> as an "element" to keep anyway), and no event-handler-shaped
// attributes on anything.
const schema: Schema = {
  ...defaultSchema,
  tagNames: (defaultSchema.tagNames ?? []).filter(
    (tag) => !["script", "iframe", "style", "object", "embed"].includes(tag)
  ),
  attributes: {
    ...defaultSchema.attributes,
    "*": (defaultSchema.attributes?.["*"] ?? []).filter(
      (attr) => !(typeof attr === "string" && attr.toLowerCase().startsWith("on"))
    ),
  },
};

export function SafeMarkdown({ children }: { children: string }) {
  return (
    <div className="prose prose-sm max-w-none dark:prose-invert">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, schema]]}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
