import { describe, expect, it } from "vitest";

import { scriptJson } from "./seo";

describe("scriptJson", () => {
  it("can't close the script tag it is written into", () => {
    const out = scriptJson({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("<");
    expect(out).not.toContain(">");
    expect(out.toLowerCase()).not.toContain("</script");
  });

  it("parses back to exactly the same data", () => {
    const value = { name: "A & B <C> \u2028 line \u2029 para", list: [1, "x"] };
    expect(JSON.parse(scriptJson(value))).toEqual(value);
  });
});
