import { Mark } from "../brand/Mark";
import { downloadUrl, repoUrl } from "../site";
import s from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={s.footer}>
      <div className="wrap">
        <a className={s.brand} href="/">
          <Mark size={26} />
          Bloomfarm
        </a>
        <nav aria-label="Links">
          <a href={repoUrl}>GitHub</a>
          <a href={downloadUrl}>Latest build</a>
          <a href={`${repoUrl}#readme`}>Docs</a>
        </nav>
        <p>
          Trading with leverage can cost you the whole margin. Nothing on this page is financial advice. Bloomfarm is
          not made by the exchanges it trades on.
        </p>
      </div>
    </footer>
  );
}
