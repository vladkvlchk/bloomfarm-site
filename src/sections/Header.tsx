import { Mark } from "../brand/Mark";
import { repoUrl } from "../site";
import { GitHubIcon } from "../ui/icons";
import s from "./Header.module.css";

/** Lies over the hero's sky. */
export function Header() {
  return (
    <header className={`wrap ${s.header}`}>
      <a className={s.brand} href="/">
        <Mark size={30} />
        Bloomfarm
      </a>
      <nav aria-label="Page">
        <a href="#when">When to use it</a>
        <a href="#points">Points</a>
        <a href="#how">How it works</a>
        <a href="#start">Get started</a>
      </nav>
      <a className={s.github} href={repoUrl}>
        <GitHubIcon />
        GitHub
      </a>
    </header>
  );
}
