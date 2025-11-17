import React, { useEffect, useState, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  TextField,
  Button,
  Card,
  CardContent,
  Typography,
  Stack,
  MenuItem,
} from "@mui/material";
import axios from "axios";
import { IncidentsContext } from "./IncidentsContext.jsx";

export default function IncidentForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { setIncidents } = useContext(IncidentsContext);

  const impactOptions = ["High", "Medium", "Low"];
  const urgencyOptions = ["High", "Medium", "Low"];

  const [formData, setFormData] = useState({
    impact: "",
    urgency: "",
    short_description: "",
  });
  const [loading, setLoading] = useState(false);

  // Fetch incident data for editing
  useEffect(() => {
    let canceled = false;
    async function fetchIncident() {
      if (!id) return;
      setLoading(true);
      try {
        const res = await axios.get(
          `http://localhost:3001/api/incidents/${id}`,
          { withCredentials: true }
        );
        if (!canceled && res.data?.result) {
          const d = res.data.result;
          setFormData({
            impact: d.impact || "",
            urgency: d.urgency || "",
            short_description: d.short_description || "",
          });
        }
      } catch (err) {
        console.error("Failed to load incident:", err);
        alert("Failed to load incident for editing.");
        navigate("/");
      } finally {
        if (!canceled) setLoading(false);
      }
    }
    fetchIncident();
    return () => {
      canceled = true;
    };
  }, [id, navigate]);

  const handleChange = (e) =>
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      let res;
      if (id) {
        // Update existing incident
        res = await axios.put(
          `http://localhost:3001/api/incidents/${id}`,
          formData,
          { withCredentials: true }
        );
        // Update the incident in context
        setIncidents((prev) =>
          prev.map((inc) => (inc.sys_id === id ? res.data.result : inc))
        );
        alert("Incident updated!");
      } else {
        // Create new incident
        res = await axios.post(
          "http://localhost:3001/api/incidents",
          formData,
          { withCredentials: true }
        );
        // Add the new incident to context
        setIncidents((prev) => [...prev, res.data.result]);
        alert("Incident created!");
      }
      navigate("/"); // Go back to Home
    } catch (err) {
      console.error("Save failed:", err);
      alert("Failed to save incident.");
    }
  };

  return (
    <Card sx={{ maxWidth: 720, mx: "auto", mt: 4, p: 2, borderRadius: 2 }}>
      <CardContent>
        <Typography
          variant="h5"
          sx={{ mb: 2, fontWeight: "700", color: id ? "#ff8c00" : "#1976d2" }}
        >
          {id ? "Update Incident" : "Create New Incident"}
        </Typography>

        <form onSubmit={handleSubmit}>
          <Stack spacing={2}>
            <TextField
              select
              label="Impact"
              name="impact"
              value={formData.impact}
              onChange={handleChange}
              size="small"
              required
            >
              {impactOptions.map((i) => (
                <MenuItem key={i} value={i}>
                  {i}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Urgency"
              name="urgency"
              value={formData.urgency}
              onChange={handleChange}
              size="small"
              required
            >
              {urgencyOptions.map((u) => (
                <MenuItem key={u} value={u}>
                  {u}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Short Description"
              name="short_description"
              value={formData.short_description}
              onChange={handleChange}
              size="small"
              required
              multiline
              rows={3}
            />

            <Stack direction="row" spacing={2}>
              <Button variant="contained" type="submit">
                {id ? "Update" : "Submit"}
              </Button>
              <Button variant="outlined" onClick={() => navigate("/")}>
                Cancel
              </Button>
            </Stack>
          </Stack>
        </form>
      </CardContent>
    </Card>
  );
}
