import farSmall from "./far-small.avif";
import far from "./far.avif";
import hill from "./hill.avif";
import nearSmall from "./near-small.avif";
import near from "./near.avif";

/** Phones get the small version. The hill has none: a phone shows a quarter of it at a time, so it needs every pixel. */
const PICTURES = {
  far: { full: far, small: farSmall },
  near: { full: near, small: nearSmall },
  hill: { full: hill, small: null },
};

type Props = {
  name: keyof typeof PICTURES;
  className?: string;
  lazy?: boolean;
  /** How much slower than the page it goes, in percent of its height. Below zero it goes faster (src/motion). */
  drift?: number;
};

/** One of the pictures that art/render.sh makes. They are decoration: whatever they show is also written next to them. */
export function Picture({ name, className, lazy, drift }: Props) {
  const { full, small } = PICTURES[name];
  return (
    <picture>
      {small && <source media="(max-width: 700px)" srcSet={small.src} />}
      <img
        className={className}
        src={full.src}
        width={full.width}
        height={full.height}
        alt=""
        loading={lazy ? "lazy" : "eager"}
        decoding="async"
        data-drift={drift}
      />
    </picture>
  );
}
