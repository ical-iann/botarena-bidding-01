// Deterministic BotArena bidding strategy.
//
// Short note on how it chooses a bid:
// Cost is 3 points per capacity unit, so a bid must lie in
// [3*size + 1, ceiling] and the order must fit the capacity left;
// otherwise it passes (no valid bid exists there). When a valid bid
// exists it shades a fraction of the room between cost and ceiling:
// it bids higher (keeps more margin, spends capacity only for good
// pay) when capacity is scarce against the orders still to come or
// when winning would nearly empty the bot, and it bids lower (near
// cost+1, to actually win the order) when capacity is plentiful for
// the orders left, when the ceiling is rich per unit, and from seat 2
// (seat 1 wins equal bids, so seat 2 shades one point lower). All
// arithmetic is integer arithmetic on the five numbers of the moment
// alone: no randomness, no clock, no state between lines, so two runs
// on the same input write identical bytes.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

function decide(order: number, size: number, ceiling: number, capacity: number, seat: number): string {
  const cost = 3 * size;
  if (size > capacity || ceiling <= cost) return "pass";

  const room = ceiling - cost; // >= 1 here
  const ordersAfter = Math.max(0, 30 - order);

  // Shade percentage of the room to ask above cost.
  let shade = 35;
  // Capacity scarcity against the orders still to come (average size 3).
  if (capacity < ordersAfter * 2) shade += 25;
  else if (capacity < ordersAfter * 3) shade += 10;
  else if (capacity > ordersAfter * 4) shade -= 20; // leftover would be wasted
  // Rich ceilings are worth winning: shade less.
  if (ceiling >= 7 * size) shade -= 15;
  else if (ceiling >= 5 * size) shade -= 7;
  // Winning a big order that nearly empties the bot must pay well.
  if (size >= 4 && capacity - size < 4) shade += 10;
  // Endgame: with at most two orders after this one, capacity kept
  // back is likely wasted, so bid close to cost to win something.
  if (ordersAfter <= 2 && shade > 10) shade = 10;

  if (shade < 0) shade = 0;
  if (shade > 80) shade = 80;

  let bid = cost + 1 + Math.floor(((room - 1) * shade) / 100);
  if (seat === 2) bid -= 1; // seat 1 wins ties; undercut by one
  if (bid < cost + 1) bid = cost + 1;
  if (bid > ceiling) bid = ceiling;
  return String(bid);
}

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const inputName = readdirSync(inputDir).filter((name) => name.endsWith(".in")).sort()[0];
const text = readFileSync(join(inputDir, inputName), "utf8");
const lines = text.split("\n").filter((line) => line.trim() !== "");
const count = Number.parseInt(lines[0], 10);
const answers: string[] = [];
for (let i = 0; i < count; i++) {
  const parts = lines[i + 1].trim().split(/\s+/).map((part) => Number.parseInt(part, 10));
  answers.push(decide(parts[0], parts[1], parts[2], parts[3], parts[4]));
}
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, inputName.replace(/\.in$/, ".out")), answers.join("\n") + "\n");
