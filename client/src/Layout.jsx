import React, { useContext } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  Container,
  IconButton,
  Tooltip,
} from "@mui/material";
import { Link, Outlet } from "react-router-dom";
import styles from "./styles/App.module.css";
import { AuthContext } from "./AuthProvider.jsx";
import { ThemeContext } from "./ThemeProviderWrapper.jsx";
import { DarkMode, LightMode } from "@mui/icons-material";

export default function Layout() {
  const { isLogged, logout, login } = useContext(AuthContext);
  const { mode, toggleTheme } = useContext(ThemeContext);

  return (
    <>
      <AppBar position="fixed" sx={{ backgroundColor: "#4b2e83" }}>
        <Toolbar sx={{ justifyContent: "space-between", gap: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: "bold", minWidth: 120 }}>
            Revature
          </Typography>

          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", justifyContent: "flex-end", flex: 1 }}>
            {isLogged ? (
              <>
                <Link className={styles.link} to="/">
                  Home
                </Link>
                <Link className={styles.link} to="/about">
                  About
                </Link>
                <Link className={styles.link} to="/does-not-exist">
                  404 Test
                </Link>
                <a className={styles.link} onClick={logout} style={{ cursor: "pointer" }}>
                  Logout
                </a>
              </>
            ) : (
              <a className={styles.link} onClick={login} style={{ cursor: "pointer" }}>
                Login
              </a>
            )}

            <Tooltip title={`Switch to ${mode === "light" ? "dark" : "light"} mode`} arrow>
              <IconButton
                sx={{
                  ml: 1,
                  color: "inherit",
                  padding: "0.5rem",
                  transition: "all 0.3s ease",
                  "&:hover": {
                    backgroundColor: "rgba(255, 255, 255, 0.12)",
                    transform: "rotate(20deg)",
                  },
                }}
                onClick={toggleTheme}
              >
                {mode === "light" ? <DarkMode sx={{ fontSize: "1.5rem" }} /> : <LightMode sx={{ fontSize: "1.5rem", color: "#FFD700" }} />}
              </IconButton>
            </Tooltip>
          </div>
        </Toolbar>
      </AppBar>

      <Container sx={{ mt: 10 }}>
        <Outlet />
      </Container>
    </>
  );
}
