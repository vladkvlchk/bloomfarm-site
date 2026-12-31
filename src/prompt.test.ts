import assert from "node:assert/strict";
import { test } from "node:test";
import { PROMPT } from "./prompt.ts";
import { downloadUrl, repoUrl } from "./site.ts";

test("the prompt sends the agent to the repository and to the latest build", () => {
  assert.ok(PROMPT.includes(`${repoUrl}\n`));
  assert.ok(PROMPT.includes(`${downloadUrl}\n`));
});

test("the prompt keeps the agent on paper and away from keys", () => {
  assert.match(PROMPT, /Paper money only/);
  assert.match(PROMPT, /Never ask me for a private key or an API key/);
  assert.match(PROMPT, /Do not edit agent-policy\.json/);
});
