import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

// Sabhi components ko import karein
import Navbar from './components/navbar';
import Home from './components/home';
import Trajectory from './components/Trajectory';
import Consequences from './components/Consequences';
import Simulator from './components/Simulator';
import About from './components/About';

function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/trajectory" element={<Trajectory />} />
        <Route path="/consequences" element={<Consequences />} />
        <Route path="/3d-simulator" element={<Simulator />} />
        <Route path="/about" element={<About />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;