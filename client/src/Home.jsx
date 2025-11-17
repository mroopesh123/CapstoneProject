import React, { useContext, useEffect, useState } from "react";
import {
  Stack,
  Typography,
  Button,
  Card,
  CardContent,
  Grid,
  TextField,
  Divider,
  Container,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "./AuthProvider.jsx";
import { IncidentsContext } from "./IncidentsContext.jsx";
import axios from "axios";

export default function Home() {
  const { isLogged } = useContext(AuthContext);
  const { incidents, setIncidents } = useContext(IncidentsContext);
  const navigate = useNavigate();
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let canceled = false;
    async function fetchData() {
      if (!isLogged || incidents.length > 0) return;
      setLoading(true);
      try {
        const res = await axios.get("http://localhost:3001/api/incidents", {
          withCredentials: true,
        });
        if (!canceled) setIncidents(res.data.result || []);
      } catch (err) {
        console.error("Failed to fetch incidents:", err);
      } finally {
        if (!canceled) setLoading(false);
      }
    }
    fetchData();
    return () => {
      canceled = true;
    };
  }, [isLogged, incidents.length, setIncidents]);

  const handleDelete = async (sys_id) => {
    if (!window.confirm("Delete this incident?")) return;
    try {
      await axios.delete(`http://localhost:3001/api/incidents/${sys_id}`, {
        withCredentials: true,
      });
      setIncidents((prev) => prev.filter((inc) => inc.sys_id !== sys_id));
      alert("Incident deleted successfully!");
    } catch (err) {
      console.error("Delete failed:", err);
      alert("Failed to delete incident.");
    }
  };

  const filtered = incidents.filter((inc) =>
    `${inc.number} ${inc.short_description} ${inc.priority} ${inc.state}`
      .toLowerCase()
      .includes(filter.toLowerCase())
  );

  if (!isLogged)
    return (
      <Typography variant="h6" align="center" sx={{ mt: 5 }}>
        Please log in to view incidents
      </Typography>
    );

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Stack spacing={3}>
        {/* Header */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "center" }}
          sx={{
            p: 2,
            borderRadius: 2,
            backgroundColor: "#1E3A8A", // dark blue
            color: "white",
          }}
          spacing={{ xs: 2, sm: 0 }}
        >
          <Typography variant="h5" sx={{ fontWeight: "bold" }}>
            Incident Management Dashboard
          </Typography>

          <Stack direction="row" spacing={1} sx={{ mt: { xs: 1, sm: 0 } }}>
            <TextField
              size="small"
              placeholder="Search incidents..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              sx={{
                backgroundColor: "white",
                borderRadius: 1,
                minWidth: 200,
              }}
            />
            <Button
              variant="contained"
              sx={{ backgroundColor: "#F59E0B" }}
              onClick={() => navigate("/incident/new")}
            >
              Create Incident
            </Button>
          </Stack>
        </Stack>

        <Divider />

        {/* Incidents Grid */}
        {loading ? (
          <Typography>Loading incidents...</Typography>
        ) : (
          <Grid container spacing={3}>
            {filtered.length === 0 && (
              <Grid item xs={12}>
                <Typography>No incidents found.</Typography>
              </Grid>
            )}

            {filtered.map((inc) => (
              <Grid key={inc.sys_id} item xs={12} sm={6} md={4}>
                <Card
                  sx={{
                    borderRadius: 2,
                    boxShadow: "0 8px 20px rgba(0,0,0,0.12)",
                    transition: "transform 0.2s ease, box-shadow 0.2s ease",
                    "&:hover": {
                      transform: "translateY(-5px)",
                      boxShadow: "0 12px 30px rgba(0,0,0,0.18)",
                    },
                  }}
                >
                  <CardContent>
                    <Stack spacing={1}>
                      <Typography
                        variant="subtitle1"
                        sx={{ fontWeight: "700", color: "#1E3A8A" }}
                      >
                        Incident #{inc.number}
                      </Typography>

                      <Typography
                        variant="body2"
                        sx={{ minHeight: 50, color: "#374151" }}
                      >
                        {inc.short_description || "—"}
                      </Typography>

                      <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
                        <Typography variant="caption">
                          State: {inc.state || "N/A"}
                        </Typography>
                        <Typography variant="caption">
                          Priority: {inc.priority || "N/A"}
                        </Typography>
                      </Stack>

                      <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                        <Button
                          variant="contained"
                          size="small"
                          sx={{ backgroundColor: "#2563EB" }}
                          onClick={() =>
                            navigate(`/incident/edit/${inc.sys_id}`)
                          }
                        >
                          Edit
                        </Button>
                        <Button
                          variant="outlined"
                          color="error"
                          size="small"
                          onClick={() => handleDelete(inc.sys_id)}
                        >
                          Delete
                        </Button>
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Stack>
    </Container>
  );
}
