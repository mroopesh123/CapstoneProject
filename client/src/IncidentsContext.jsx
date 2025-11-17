// src/IncidentsContext.jsx
import { createContext, useState } from "react";

export const IncidentsContext = createContext();

export function IncidentsProvider({ children }) {
  const [incidents, setIncidents] = useState([]);
  return (
    <IncidentsContext.Provider value={{ incidents, setIncidents }}>
      {children}
    </IncidentsContext.Provider>
  );
}
