import { BrowserRouter, Routes, Route } from "react-router";
import Home from "./pages/Home";
import HowToPlayPage from "./pages/HowToPlay";
import CodenamesPage from "@/games/codenames";
import FoilPage from "@/games/foil";

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, "") || "/";

  return (
    <BrowserRouter basename={basename === "/" ? undefined : basename}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/how-to-play" element={<HowToPlayPage />} />
        <Route path="/codenames" element={<CodenamesPage />} />
        <Route path="/codenames/:code" element={<CodenamesPage />} />
        <Route path="/foil" element={<FoilPage />} />
        <Route path="/foil/:code" element={<FoilPage />} />
      </Routes>
    </BrowserRouter>
  );
}
