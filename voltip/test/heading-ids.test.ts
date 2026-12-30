import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createMarkdownRenderer, disposeMdItInstance, type MarkdownRenderer } from "vitepress";
import { shared } from "../src/.vitepress/config/shared";

describe("Explicit guide links", () => {
  let md: MarkdownRenderer;
  beforeAll(async () => {
    md = await createMarkdownRenderer("src", { ...shared.markdown, highlight: (code) => code });
  });
  afterAll(() => disposeMdItInstance());

  // The production provider guide uses {#groq}, but the old renderer emitted #groq-groq.
  it("regression: resolves the links in both languages without showing the marker", () => {
    for (const [title, id] of [["Groq", "groq"], ["边说边识别时悬浮窗没有显示文字", "no-live-text"]] as const) {
      const html = md.render("## " + title + " {#" + id + "}");
      expect(html).toContain('id="' + id + '"');
      expect(html).toContain('href="#' + id + '"');
      expect(html).toContain(title);
      expect(html).not.toContain("{#");
    }
  });

  it("retains braces outside headings and literal examples in code spans", () => {
    expect(md.render("| State |\n|---|\n| Processing{transcribing → refining?} |")).toContain("Processing{transcribing → refining?}");
    expect(md.render("Paragraph {#unchanged}")).toContain("Paragraph {#unchanged}");
    expect(md.render("## Example " + String.fromCharCode(96) + "{#sample}" + String.fromCharCode(96))).toContain("<code>{#sample}</code>");
    expect(md.render("## Example {.class}")).toContain("Example {.class}");
  });
});
