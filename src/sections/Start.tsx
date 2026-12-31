import { Picture } from "../pictures/Picture";
import { PROMPT } from "../prompt";
import { downloadUrl, repoUrl } from "../site";
import { CopyPrompt } from "../ui/CopyPrompt";
import { DownloadIcon } from "../ui/icons";
import s from "./Start.module.css";

export function Start() {
  return (
    <section className="wrap section" id="start">
      <div className="head">
        <h2>Install it yourself, or ask your agent</h2>
        <p data-rise="1">
          The app, its code and its docs are <a href={repoUrl}>on GitHub</a>. You need a Mac with Apple silicon. The app
          is 13 MB.
        </p>
      </div>
      <div className={s.ways} data-book>
        <div className={s.self}>
          <h3>Download it yourself</h3>
          <ol>
            <li data-rise="1">
              Get the latest build from <a href={downloadUrl}>GitHub releases</a>.
            </li>
            <li data-rise="2">Move Bloomfarm.app to your Applications folder and open it.</li>
            <li data-rise="3">
              macOS blocks the first launch, because the app has no Apple developer certificate. Open System Settings,
              then Privacy &amp; Security, and choose Open Anyway.
            </li>
          </ol>
          <p data-rise="4">
            You can also build it from the code: run <code>scripts/build-app.sh</code>. After an update, macOS asks once
            before the app reads its keys.
          </p>
          <a className="button" href={downloadUrl}>
            <DownloadIcon />
            Download for Mac
          </a>
        </div>
        <div className={s.agent}>
          <Picture className={s.far} name="far" lazy drift={6} />
          <h3>Ask your AI agent</h3>
          <p>
            Paste this prompt to an agent that can run commands on your Mac, like Claude Code or Codex. It installs the
            app and prepares your first grid on paper.
          </p>
          <pre className={s.prompt} tabIndex={0} aria-label="The prompt">
            <span data-draw="">{PROMPT}</span>
          </pre>
          <Picture className={s.near} name="near" lazy drift={-5} />
          <CopyPrompt className={`button light ${s.copy}`} label="Copy prompt" />
        </div>
      </div>
    </section>
  );
}
