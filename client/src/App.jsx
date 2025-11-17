import React from "react";
import { Routes, Route } from "react-router-dom";
import Layout from "./Layout.jsx";
import Home from "./Home.jsx";
import About from "./About.jsx";
import NotFound from "./NotFound.jsx";
import IncidentForm from "./IncidentForm.jsx";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/incident/new" element={<IncidentForm />} />
        <Route path="/incident/edit/:id" element={<IncidentForm />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
