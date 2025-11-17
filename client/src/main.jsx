import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import ThemeProviderWrapper from "./ThemeProviderWrapper.jsx";
import { AuthProvider } from "./AuthProvider.jsx";
import { IncidentsProvider } from "./IncidentsContext.jsx"; // ← import

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ThemeProviderWrapper>
          <IncidentsProvider>
            <App />
          </IncidentsProvider>
        </ThemeProviderWrapper>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
