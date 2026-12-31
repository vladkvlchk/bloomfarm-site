import { Motion } from "../motion/Motion";
import { Cycle } from "../sections/Cycle";
import { End } from "../sections/End";
import { FirstGrid } from "../sections/FirstGrid";
import { Footer } from "../sections/Footer";
import { Header } from "../sections/Header";
import { Hero } from "../sections/Hero";
import { Markets } from "../sections/Markets";
import { Points } from "../sections/Points";
import { Questions } from "../sections/Questions";
import { Safety } from "../sections/Safety";
import { Start } from "../sections/Start";

export default function Page() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Markets />
        <Points />
        <Cycle />
        <Start />
        <FirstGrid />
        <Safety />
        <Questions />
        <End />
      </main>
      <Footer />
      <Motion />
    </>
  );
}
