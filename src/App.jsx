import Nav from "./Nav";
import SpeedoBot from "./SpeedoBot";
import RetellWidget from "./components/RetellWidget";
import MobileQuickNav from "./components/MobileQuickNav";
import BackToTop from "./components/BackToTop";

export default function App() {
  return (
    <>
      <Nav />
      <MobileQuickNav />
      <BackToTop />
      <SpeedoBot />
      <RetellWidget />
    </>
  );
}
