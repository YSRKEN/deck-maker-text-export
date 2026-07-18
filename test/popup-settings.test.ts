// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { settingsFromForm } from "../src/ui/popup";

describe("settingsFromForm", () => {
  it("reads format/detail/header/delimiter from form controls", () => {
    document.body.innerHTML = `
      <form>
        <select name="format"><option value="csv" selected>csv</option></select>
        <select name="detail"><option value="withInfo" selected>withInfo</option></select>
        <input type="checkbox" name="header" checked>
        <select name="csvDelimiter"><option value="\t" selected>tab</option></select>
      </form>`;
    const s = settingsFromForm(document.querySelector("form")!);
    expect(s.format).toBe("csv");
    expect(s.detail).toBe("withInfo");
    expect(s.header).toBe(true);
    expect(s.csvDelimiter).toBe("\t");
  });
});
