import { BrowserRouter, Routes, Route } from "react-router";
import Home from "./pages/Home";
import CodenamesPage from "@/games/codenames";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/codenames" element={<CodenamesPage />} />
        <Route path="/codenames/:code" element={<CodenamesPage />} />
      </Routes>
    </BrowserRouter>
  );
}
