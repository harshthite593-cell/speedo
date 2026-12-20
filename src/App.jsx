import { useLocation } from "react-router-dom";
import Nav from "./Nav";
import CommuterBackground from "./components/CommuterBackground";
import RideSharePage from "./RideSharePage";
import SpeedoBot from "./SpeedoBot";
import RetellWidget from "./components/RetellWidget";
import MobileQuickNav from "./components/MobileQuickNav";
import BackToTop from "./components/BackToTop";
import VoiceRideAssistant from "./components/VoiceRideAssistant";

export default function App() {
  const location = useLocation();
  return (
    <>
      <CommuterBackground />
      {location.pathname === "/ride-share" ? <RideSharePage /> : <>
      <Nav />
      <MobileQuickNav />
      <BackToTop />
      <VoiceRideAssistant />
      <SpeedoBot />
      {location.pathname !== "/passengerpage" && <RetellWidget />}
      </>}
    </>
  );
}
