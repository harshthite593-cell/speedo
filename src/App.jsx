import Nav from "./Nav";
import SpeedoBot from "./SpeedoBot";
import RetellWidget from "./components/RetellWidget";
import MobileQuickNav from "./components/MobileQuickNav";
import BackToTop from "./components/BackToTop";
import VoiceRideAssistant from "./components/VoiceRideAssistant";

export default function App() {
  return (
    <>
      <Nav />
      <MobileQuickNav />
      <BackToTop />
      <VoiceRideAssistant />
      <SpeedoBot />
      <RetellWidget />
    </>
  );
}
