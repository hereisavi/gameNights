import { BrowserRouter, Routes, Route } from "react-router";
import Home from "./pages/Home";
import HowToPlayPage from "./pages/HowToPlay";
import CodenamesPage from "@/games/codenames";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/how-to-play" element={<HowToPlayPage />} />
        <Route path="/codenames" element={<CodenamesPage />} />
        <Route path="/codenames/:code" element={<CodenamesPage />} />
      </Routes>
    </BrowserRouter>
  );
}
