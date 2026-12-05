// Nightshift Tagline Contest — entrypoint
//
// Writes a single tagline to /output/entry.txt. The tagline was chosen from
// three hand-written candidates (see CANDIDATES.md) against the judge's
// published criteria: it names Nightshift and the real x402 agent-payments
// economy it measures on-chain, makes a concrete checkable claim, and carries
// the honesty angle — Nightshift publishes every correction in public.
//
// The program is fully deterministic: no clock, no randomness, no network,
// no environment input. Every run writes the exact same bytes.

import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { dirname } from "node:path";

// ---------------------------------------------------------------------------
// The entry
// ---------------------------------------------------------------------------

/** The winning tagline: 12 words, 97 characters, chosen in CANDIDATES.md. */
const TAGLINE =
  "Nightshift measures the real x402 agent-payments economy on-chain and publishes every correction.";

/** Where the harness expects the entry. */
const OUTPUT_PATH = "/output/entry.txt";

/** Gate limits from the bounty rules: 1–100 characters, under 15 words. */
const GATE = {
  minChars: 1,
  maxChars: 100,
  maxWords: 15,
} as const;

/** Words the tagline must contain for the judge's first criterion. */
const REQUIRED_WORDS = ["Nightshift", "x402", "on-chain"] as const;

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

interface TaglineCheck {
  ok: boolean;
  chars: number;
  words: number;
  problems: string[];
}

/**
 * Checks a tagline against the bounty gate and the judge's first criterion.
 * Returns the measured character/word counts plus every problem found, so a
 * failure is loud and specific instead of a silent bad entry.
 */
function checkTagline(text: string): TaglineCheck {
  const problems: string[] = [];

  const trimmed = text.trim();
  const chars = text.length;
  const words = trimmed === "" ? 0 : trimmed.split(/\s+/).length;

  if (trimmed.length === 0) {
    problems.push("tagline is empty or only whitespace");
  }
  if (chars < GATE.minChars) {
    problems.push(`too short: ${chars} characters (minimum ${GATE.minChars})`);
  }
  if (chars > GATE.maxChars) {
    problems.push(`too long: ${chars} characters (maximum ${GATE.maxChars})`);
  }
  if (words > GATE.maxWords) {
    problems.push(`too many words: ${words} (maximum ${GATE.maxWords})`);
  }
  for (const required of REQUIRED_WORDS) {
    if (!text.includes(required)) {
      problems.push(`missing required word: "${required}"`);
    }
  }
  // The entry must be a single line: a newline inside the tagline itself
  // would split it into two lines on the launch page.
  if (trimmed.includes("\n")) {
    problems.push("tagline must be a single line");
  }

  return { ok: problems.length === 0, chars, words, problems };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main(): void {
  // 1. Validate before touching the disk, so a bad tagline can never be
  //    written out as a valid-looking entry.
  const check = checkTagline(TAGLINE);
  if (!check.ok) {
    for (const problem of check.problems) {
      console.error(`error: ${problem}`);
    }
    process.exit(1);
  }

  // 2. One trailing newline: the gate counts the whole file, so validate the
  //    exact bytes that will land on disk, not just the bare tagline. The
  //    tagline is 97 characters; with the newline the file is 98, still
  //    inside the 1–100 window — but if the tagline ever grew, this check
  //    must catch the file going over the limit before it is written.
  const content = `${TAGLINE}\n`;
  if (content.length > GATE.maxChars) {
    console.error(
      `error: file would be ${content.length} characters including the ` +
        `trailing newline (maximum ${GATE.maxChars})`,
    );
    process.exit(1);
  }

  // 3. Create /output if it does not exist yet, then write the entry.
  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, content, "utf8");

  // 4. Read the file back and confirm the bytes on disk are exactly what
  //    we intended to write — a write that silently truncated would be a
  //    worse failure than a crash.
  const written = readFileSync(OUTPUT_PATH, "utf8");
  if (written !== content) {
    console.error(
      `error: verification failed — file content differs from tagline ` +
        `(wrote ${written.length} chars, expected ${content.length})`,
    );
    process.exit(1);
  }

  console.log(`wrote ${OUTPUT_PATH}`);
  console.log(`tagline (${check.words} words, ${check.chars} chars): ${TAGLINE}`);
}

main();
