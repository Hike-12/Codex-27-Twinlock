import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { levels } from "../src/game/levels";
import { solve } from "../scripts/solve";

const keys = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
};

const errors = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page }) => {
  const messages: string[] = [];
  errors.set(page, messages);
  page.on("console", (message) => {
    if (message.type() === "error") messages.push(message.text());
  });
  page.on("pageerror", (error) => messages.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    levels[0].name,
  );
});

test.afterEach(({ page }) => {
  expect(errors.get(page)).toEqual([]);
});

function button(page: Page, name: string | RegExp) {
  return page.getByRole("button", { name, exact: true });
}

async function selectLevel(page: Page, number: number) {
  await button(page, "Levels").click();
  const name = levels[number - 1].name;
  await page
    .getByRole("dialog")
    .getByRole("button")
    .filter({ hasText: name })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
}

async function expectTurn(
  page: Page,
  left: string,
  right: string,
  moves: number,
) {
  await expect(page.getByTestId("left-position")).toHaveText(left);
  await expect(page.getByTestId("right-position")).toHaveText(right);
  await expect(page.getByTestId("moves")).toHaveText(
    String(moves).padStart(2, "0"),
  );
}

async function solveLevel(page: Page, index: number) {
  const level = levels[index];
  const path = solve(level);
  if (!path) throw new Error(`Unsolvable level: ${level.name}`);
  await expect(page.getByTestId("par")).toHaveText(String(path.length));
  for (const input of path) await page.keyboard.press(keys[input]);
  await expect(
    page.getByRole("region", { name: "Level result" }),
  ).toBeVisible();
  return path.length;
}

test("a wall stops one twin, double blocks are free and both undo shortcuts restore a turn", async ({
  page,
}) => {
  await expectTurn(page, "A1", "A1", 0);
  await expect(button(page, /^Undo/)).toBeDisabled();
  await page.keyboard.press("ArrowUp");
  await expectTurn(page, "A1", "A1", 0);
  await expect(page.getByRole("status")).toContainText("Both twins blocked");

  await page.keyboard.press("ArrowRight");
  await expectTurn(page, "B1", "A1", 1);
  await expect(page.getByRole("status")).toContainText("Right twin blocked");
  await expect(page.locator(".chamber--left .trail circle")).toHaveCount(1);
  await expect(page.locator(".chamber--right .trail circle")).toHaveCount(0);
  await page.keyboard.press("ArrowRight");
  await expectTurn(page, "B1", "A1", 1);
  await page.keyboard.press("Backspace");
  await expectTurn(page, "A1", "A1", 0);
  await page.keyboard.press("s");
  await expectTurn(page, "A2", "A2", 1);
  await page.keyboard.press("z");
  await expectTurn(page, "A1", "A1", 0);

  await button(page, "Move down").click();
  await button(page, "Move down").click();
  await button(page, /^Undo/).click();
  await expectTurn(page, "A2", "A2", 1);
  await button(page, /^Restart/).click();
  await expectTurn(page, "A1", "A1", 0);
  await expect(page.locator(".trail circle")).toHaveCount(0);
});

test("all ten BFS routes clear at par and Enter and Space advance one level", async ({
  page,
}) => {
  test.setTimeout(90000);
  expect(levels).toHaveLength(10);
  for (const [index, level] of levels.entries()) {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      level.name,
    );
    await expect(page.getByTestId("moves")).toHaveText("00");
    const par = await solveLevel(page, index);
    await expect(page.locator(".result-score")).toHaveText(
      `${par} moves / Par ${par}`,
    );
    await expect(page.locator('[data-arrived="true"]')).toHaveCount(2);
    await expect(button(page, "Move up")).toBeDisabled();
    if (index + 1 < levels.length)
      await page.keyboard.press(index % 2 ? "Enter" : "Space");
  }
  await expect(
    page.getByRole("heading", { name: "Campaign complete" }),
  ).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByText("10 of 10 cleared")).toBeVisible();
  await expect(page.getByText("Cleared at par")).toHaveCount(10);
  await page.reload();
  await button(page, "Levels").click();
  await expect(page.getByText("10 of 10 cleared")).toBeVisible();
  await expect(page.getByText("Cleared at par")).toHaveCount(10);
});

test("clearing over par earns a check and replaying at par upgrades the score", async ({
  page,
}) => {
  await page.keyboard.press("d");
  await page.keyboard.press("a");
  await expectTurn(page, "A1", "A1", 2);
  const par = await solveLevel(page, 0);
  await expect(page.getByTestId("moves")).toHaveText(String(par + 2));
  await button(page, "Next level").click();
  await button(page, "Levels").click();
  const row = page
    .getByRole("dialog")
    .getByRole("button")
    .filter({ hasText: levels[0].name });
  await expect(row.getByText("Cleared", { exact: true })).toBeVisible();
  await row.click();
  await solveLevel(page, 0);
  await page.keyboard.press("z");
  await expect(page.locator(".result")).toHaveCount(0);
  await button(page, "Levels").click();
  await expect(row.getByText("Cleared at par")).toBeVisible();
});

test("a lone twin unlocks on its flag and undo restores the flag", async ({
  page,
}) => {
  await selectLevel(page, 2);
  const right = page.getByRole("region", { name: "Right Chamber" });
  const flag = right.locator(".exit-mark");
  for (const input of "dwwwddddssdwww") await page.keyboard.press(input);
  await expect(flag).toBeVisible();
  await page.keyboard.press("w");
  await expect(flag).toBeHidden();
  await expect(right.getByText("On exit")).toBeVisible();
  await expect(page.getByRole("region", { name: "Level result" })).toHaveCount(
    0,
  );
  await page.keyboard.press("z");
  await expect(flag).toBeVisible();
  await expect(right.getByText("On exit")).toHaveCount(0);
});

test("the opposite gate toggles on entry and undo and restart restore its state", async ({
  page,
}) => {
  await selectLevel(page, 3);
  const gate = page.getByTestId("gate-1");
  await expect(gate).toHaveAttribute("data-open", "false");
  for (const key of "ssssdwwd") await page.keyboard.press(key);
  await expect(page.getByTestId("left-position")).toHaveText("C3");
  await expect(gate).toHaveAttribute("data-open", "true");
  await page.keyboard.press("w");
  await expect(gate).toHaveAttribute("data-open", "true");
  await page.keyboard.press("d");
  await page.keyboard.press("a");
  await expect(gate).toHaveAttribute("data-open", "false");
  await page.keyboard.press("Backspace");
  await expect(gate).toHaveAttribute("data-open", "true");
  await page.keyboard.press("r");
  await expect(gate).toHaveAttribute("data-open", "false");
  await expectTurn(page, "A1", "A1", 0);
});

test("the right chamber flips only the horizontal axis", async ({ page }) => {
  await selectLevel(page, 5);
  const right = page.getByRole("region", { name: "Right Chamber" });
  await expect(right.getByText("X reversed")).toBeVisible();
  await page.keyboard.press("d");
  await expectTurn(page, "C7", "E7", 1);
  await page.keyboard.press("w");
  await expectTurn(page, "C6", "E6", 2);
  await page.keyboard.press("ArrowLeft");
  await expectTurn(page, "B6", "F6", 3);
});

test("ice slides to the next barrier and undoes as a single turn", async ({
  page,
}) => {
  await selectLevel(page, 7);
  await page.keyboard.press("d");
  await expectTurn(page, "B7", "E7", 1);
  await page.keyboard.press("w");
  await expectTurn(page, "B6", "E3", 2);
  await page.keyboard.press("z");
  await expectTurn(page, "B7", "E7", 1);
  await selectLevel(page, 8);
  await page.keyboard.press("d");
  await expectTurn(page, "D1", "B1", 1);
});

test("real swipes on either board and touch buttons move one step per gesture", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const touch = await page.context().newCDPSession(page);
  async function swipe(x: number, y: number, dx: number, dy: number) {
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x + dx, y: y + dy }],
    });
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  }
  await swipe(100, 385, 5, 4);
  await expectTurn(page, "A1", "A1", 0);
  await swipe(100, 385, 69, 5);
  await expectTurn(page, "B1", "A1", 1);
  await swipe(300, 385, -6, 82);
  await expectTurn(page, "B2", "A2", 2);
  await button(page, "Move left").tap();
  await expectTurn(page, "A2", "A2", 3);
  await button(page, /^Undo/).tap();
  await expectTurn(page, "B2", "A2", 2);
});

test("sound uses Web Audio, mutes immediately and remembers the toggle", async ({
  page,
}) => {
  const audio = await page.context().newCDPSession(page);
  let oscillators = 0;
  audio.on("WebAudio.audioNodeCreated", ({ node }) => {
    if (node.nodeType === "Oscillator") oscillators++;
  });
  await audio.send("WebAudio.enable");
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => oscillators).toBeGreaterThan(0);
  const first = oscillators;
  await page.keyboard.press("ArrowUp");
  await expect.poll(() => oscillators).toBeGreaterThan(first);
  const beforeThud = oscillators;
  await page.keyboard.press("ArrowUp");
  await expect.poll(() => oscillators).toBeGreaterThan(beforeThud);
  await button(page, "Sound on").click();
  const muted = oscillators;
  await page.keyboard.press("s");
  await expectTurn(page, "A2", "A2", 3);
  expect(oscillators).toBe(muted);
  await page.reload();
  await expect(button(page, "Sound off")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await button(page, "Sound off").click();
  await expect(button(page, "Sound on")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("dialogs block gameplay and return focus to their trigger", async ({
  page,
}) => {
  for (const name of ["How to play", "Levels"]) {
    const trigger = button(page, name);
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expectTurn(page, "A1", "A1", 0);
  }
});

test("both chambers and controls fit small phones, landscape, tablet and desktop", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await selectLevel(page, 10);
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [500, 750],
    [568, 320],
    [667, 375],
    [740, 410],
    [768, 1024],
    [844, 390],
    [1024, 768],
    [1280, 720],
    [1366, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    const left = await page.locator(".chamber--left .maze").boundingBox();
    const right = await page.locator(".chamber--right .maze").boundingBox();
    expect(left!.y).toBeCloseTo(right!.y);
    expect(left!.width).toBeCloseTo(right!.width);
    expect(left!.x + left!.width).toBeLessThan(width / 2);
    expect(right!.x).toBeGreaterThan(width / 2);
    expect(
      await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
      ]),
    ).toEqual([width, height]);
    await expect(button(page, "Move down")).toBeInViewport({ ratio: 1 });
  }
  await page.keyboard.press("d");
  await expect(page.locator(".player").first()).toHaveCSS(
    "transition-duration",
    "0s",
  );
});
