import { downloadUrl, repoUrl } from "./site.ts";

/**
 * What "Copy prompt" puts on the clipboard. The commands and the limits come from the app's README: the agent works
 * through the `bloomfarm` command line, and only a person adds accounts and opens real money.
 */
export const PROMPT = `Install Bloomfarm on this Mac and help me run my first grid on paper.

Bloomfarm is a Mac app that runs grid bots on Lighter, Entropy, RISEx and QFEX.
Code and docs: ${repoUrl}
Latest build: ${downloadUrl}

1. Check that this Mac has Apple silicon: "uname -m" prints arm64. If it does not, stop and tell me.
2. Download the latest build and move Bloomfarm.app to /Applications. If there is no build, clone the repository and run scripts/build-app.sh. It needs Rust and makes dist/Bloomfarm.app.
3. If macOS blocks the app, tell me to allow it in System Settings, under Privacy & Security. Do not turn off any protection yourself.
4. The command line tool is /Applications/Bloomfarm.app/Contents/MacOS/bloomfarm. Run "bloomfarm help" first, then "bloomfarm start".
5. Ask me which coin I want to trade and what I think its price will do:
   - A strong move up or down: tell me that a grid is the wrong tool for it.
   - Sideways or slowly up: prepare a long grid.
   - Sideways or slowly down: prepare a short grid.
6. Backtest two or three versions, each with a stop-loss, and show me the results in one table.
7. Start the version I choose on paper. Then show me how to check it and how to stop it.

Rules:
- Paper money only. I open real money myself.
- Never ask me for a private key or an API key. I add accounts in the app window.
- Do not edit agent-policy.json.
`;
