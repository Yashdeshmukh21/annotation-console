import { normalizeTask } from "@/lib/normalize";
import type { RawTask } from "@/types/raw";

function raw(overrides: Partial<RawTask>): RawTask {
  return {
    id: "t1",
    title: "Some task",
    type: "image",
    status: "todo",
    assignee: null,
    annotationCount: 3,
    updatedAt: 1719600000000,
    ...overrides,
  };
}

describe("normalizeTask", () => {
  it("passes through a well-formed task unchanged in shape", () => {
    const result = normalizeTask(raw({}));
    expect(result).toMatchObject({
      id: "t1",
      type: "image",
      status: "todo",
      annotationCount: 3,
    });
  });

  it.each([
    ["InProgress", "in_progress"],
    ["in_progress", "in_progress"],
    ["QA", "qa"],
    ["BLOCKED", "blocked"],
    ["done", "done"],
    ["todo", "todo"],
    ["something-unrecognized", "todo"],
  ])("normalizes status %s to %s", (input, expected) => {
    const result = normalizeTask(raw({ status: input }));
    expect(result.status).toBe(expected);
  });

  it("normalizes an epoch-ms number timestamp as-is", () => {
    const result = normalizeTask(raw({ updatedAt: 1719600000000 }));
    expect(result.updatedAt).toBe(1719600000000);
  });

  it("normalizes an ISO string timestamp to the equivalent epoch-ms", () => {
    const iso = new Date(1719600000000).toISOString();
    const result = normalizeTask(raw({ updatedAt: iso }));
    expect(result.updatedAt).toBe(1719600000000);
  });

  it("normalizes a numeric-string annotationCount", () => {
    const result = normalizeTask(raw({ annotationCount: "42" }));
    expect(result.annotationCount).toBe(42);
  });

  it("treats a null assignee as unassigned, not an error", () => {
    const result = normalizeTask(raw({ assignee: null }));
    expect(result.assignee).toBeNull();
  });

  it("keeps a well-formed assignee", () => {
    const result = normalizeTask(
      raw({ assignee: { id: "u1", name: "Asha" } })
    );
    expect(result.assignee).toEqual({ id: "u1", name: "Asha" });
  });

  it("routes an unrecognized type to the 'unknown' branch instead of dropping the task", () => {
    const result = normalizeTask(raw({ type: "video" }));
    expect(result.type).toBe("unknown");
    if (result.type === "unknown") {
      expect(result.rawType).toBe("video");
    }
  });

  it("never throws on a task missing optional meta", () => {
    const withoutMeta = raw({});
    delete (withoutMeta as { meta?: unknown }).meta;
    expect(() => normalizeTask(withoutMeta)).not.toThrow();
  });
});
