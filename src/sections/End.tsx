import { Picture } from "../pictures/Picture";
import { downloadUrl } from "../site";
import { CopyPrompt } from "../ui/CopyPrompt";
import { DownloadIcon } from "../ui/icons";
import s from "./End.module.css";

export function End() {
  return (
    <section className={s.end} data-open>
      <h2>Plant your first grid</h2>
      <p data-rise="1">Start on paper, with a fake balance and live prices.</p>
      <div className={s.actions} data-rise="2">
        <a className="button" href={downloadUrl}>
          <DownloadIcon />
          Download for Mac
        </a>
        <CopyPrompt className="button light" label="Copy prompt for your AI agent" />
      </div>
      <Picture className={s.far} name="far" lazy drift={7} />
      <p className={s.name} aria-hidden="true" data-grow>
        {[..."Bloomfarm"].map((letter, i) => (
          <span key={i}>{letter}</span>
        ))}
      </p>
      <Picture className={s.near} name="near" lazy drift={-4} />
    </section>
  );
}
