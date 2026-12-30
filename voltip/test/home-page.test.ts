import { describe, expect, it, vi } from "vitest";

import { keepExistingFilm } from "../src/.vitepress/config/film";
import { headingCharacters } from "../src/.vitepress/config/heading-characters";
import { coded, heading, struck } from "../src/.vitepress/theme/components/inline";
import { REST, createKeys, pose } from "../src/.vitepress/theme/keyboard/layout";
import { boxInStill } from "../src/.vitepress/theme/keyboard/views";
import { VOICES, voice } from "../src/.vitepress/theme/keyboard/voice";

describe("the home page's words", () => {
  it("breaks a heading where it says so and escapes the rest", () => {
    expect(heading("one,|two <b>")).toBe("one,<wbr>two &lt;b&gt;");
    expect(heading("one\ntwo")).toBe("one<br>two");
  });

  it("marks code, and nothing inside it", () => {
    expect(coded("run `cargo test` & <go>")).toBe("run <code>cargo test</code> &amp; &lt;go&gt;");
  });

  it("splits a sentence into what stays and what was struck", () => {
    expect(struck("~~Um,~~ so ~~like~~ it")).toEqual([
      { text: "Um,", gone: true },
      { text: " so ", gone: false },
      { text: "like", gone: true },
      { text: " it", gone: false },
    ]);
    expect(struck("plain")).toEqual([{ text: "plain", gone: false }]);
  });

  it("collects the characters the heading face needs, and only Chinese ones", () => {
    const characters = headingCharacters({
      hero: { text: "按下，\nspeak" },
      home: { polish: { title: "嗯", said: "~~那个~~好", written: "好。" }, faq: { title: "问", items: [{ q: "不要", a: "不要" }] } } as never,
    });
    expect([...characters].sort()).toEqual([..."按下，嗯那个好。问"].sort());
    expect(headingCharacters({}).size).toBe(0);
  });
});

describe("keepExistingFilm", () => {
  const home = () => ({
    take: {},
    film: { title: "t", src: "/media/f.mp4", poster: "/media/f.webp", portrait: { src: "/media/p.mp4", poster: "/media/p.webp" }, play: "p", link: "l", caption: "c", failed: "f" },
  });
  const run = (files: string[]) => {
    const page = home();
    const warn = vi.fn();
    keepExistingFilm("index.md", page, (path) => files.includes(path), warn);
    return { film: page.film as Partial<ReturnType<typeof home>["film"]> | undefined, warned: warn.mock.calls.flat().join() };
  };

  it("leaves a complete film alone", () => {
    expect(run(["/media/f.mp4", "/media/f.webp", "/media/p.mp4", "/media/p.webp"])).toEqual({ film: home().film, warned: "" });
  });

  it("drops what is not there, down to the whole band, and names it", () => {
    const wide = run(["/media/f.mp4"]);
    expect(wide.film).toMatchObject({ src: "/media/f.mp4" });
    expect(wide.film).not.toHaveProperty("poster");
    expect(wide.film).not.toHaveProperty("portrait");
    expect(wide.warned).toContain("/media/f.webp");
    expect(wide.warned).toContain("/media/p.mp4");
    expect(run([]).film).toBeUndefined();
    expect(run(["/media/f.mp4", "/media/p.mp4"]).film?.portrait).toEqual({ src: "/media/p.mp4" });
  });

  it("does not touch a page of another layout", () => {
    const page = { film: { src: "/x" } };
    keepExistingFilm("index.md", page, () => false, () => undefined);
    expect(page).toEqual({ film: { src: "/x" } });
  });
});

describe("the keyboard", () => {
  const keys = createKeys();

  it("has the main key between the space bar and the slash's row, each named key once", () => {
    const named = keys.filter((key) => key.role).map((key) => key.role);
    expect(named.sort()).toEqual(["main", "shift", "slash"]);
    const byRole = (role: "main" | "slash" | "shift") => keys.find((key) => key.role === role)!;
    const [main, slash, shift] = [byRole("main"), byRole("slash"), byRole("shift")] as const;
    expect(slash.row).toBe(shift.row);
    expect(main.row).toBe(slash.row + 1);
    expect(shift.x).toBeGreaterThan(slash.x);
  });

  it("rests in silence, and rises with a voice, the back row highest and the main key never", () => {
    const quiet = pose(keys, [{ t: 0, level: 0 }], 0);
    // The app's waveform keeps a little height in silence, and so do the rows that follow it.
    for (const height of quiet) {
      expect(height).toBeGreaterThanOrEqual(REST);
      expect(height).toBeLessThan(REST + 0.1);
    }
    for (const name of VOICES) {
      const { history, still, length } = voice(name);
      expect(still).toBeLessThan(length);
      const heights = pose(keys, history, still);
      const highest = (row: number) => Math.max(...heights.filter((_, i) => keys[i]!.row === row));
      expect(highest(0)).toBeGreaterThan(REST + 0.8);
      expect(highest(0)).toBeGreaterThan(highest(1));
      expect(highest(1)).toBeGreaterThan(highest(3));
      expect(heights[keys.findIndex((key) => key.role === "main")]).toBe(REST);
    }
  });

  it("finds the main key in the still picture however the page crops it", () => {
    const main = keys.find((key) => key.role === "main")!;
    main.height = REST;
    const whole = boxInStill(main, 1440, 994);
    expect(whole.x).toBeGreaterThan(720);
    expect(whole.x + whole.width).toBeLessThan(1440);
    // Twice as wide and as high: twice the size. Wider only: the top is cut, the bottom stays.
    expect(boxInStill(main, 2880, 1988).width).toBeCloseTo(2 * whole.width);
    const cut = boxInStill(main, 1440, 900);
    expect(cut).toMatchObject({ x: whole.x, width: whole.width });
    expect(900 - cut.y).toBeCloseTo(994 - whole.y);
    // Higher only: it fills the height, and both sides are cut alike.
    const high = boxInStill(main, 1440, 1491);
    expect(high.x - 720).toBeCloseTo(1.5 * (whole.x - 720));
    // A narrow page has a picture of its own.
    const narrow = boxInStill(main, 390, 304);
    expect(narrow.x).toBeGreaterThan(195);
    expect(narrow.x + narrow.width).toBeLessThan(390);
  });
});
