const axios = require("axios");

/* ===================== ROUTE API ===================== */
exports.getRoute = async (req, res) => {
  try {
    const { startLat, startLng, endLat, endLng } = req.query;

    if (!startLat || !startLng || !endLat || !endLng) {
      return res.status(400).json({
        success: false,
        message: "Missing coordinates",
      });
    }

    const response = await axios.get(
      "https://api.geoapify.com/v1/routing",
      {
        params: {
          waypoints: `${startLat},${startLng}|${endLat},${endLng}`,
          mode: "drive",
          details: "instruction", // 🔥 REQUIRED FOR TURNS
          apiKey: process.env.GEOAPIFY_API_KEY,
        },
        timeout: 15000,
      }
    );

    const feature = response.data?.features?.[0];
    if (!feature) {
      return res.status(502).json({
        success: false,
        message: "No route returned",
      });
    }

    const distanceKm = feature.properties?.distance
      ? Number((feature.properties.distance / 1000).toFixed(2))
      : null;

    const durationMin = feature.properties?.time
      ? Math.round(feature.properties.time / 60)
      : null;

    // ✅ TURN-BY-TURN STEPS
    const steps =
      feature.properties?.legs?.[0]?.steps?.map((step) => ({
        instruction: step.instruction?.text,
        distance: step.distance,
        duration: step.time,
        location: {
          lat: step.instruction?.location?.[1],
          lng: step.instruction?.location?.[0],
        },
      })) || [];

    res.json({
      success: true,
      geometry: feature.geometry, // for polyline
      distanceKm,
      durationMin,
      steps, // 🔥 TURN-BY-TURN DATA
    });
  } catch (err) {
    console.error("Route error:", err.message);
    res.status(500).json({ success: false, message: "Route failed" });
  }
};

/* ===================== AUTOCOMPLETE API ===================== */
exports.autocomplete = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json({ features: [] });

    const response = await axios.get(
      "https://api.geoapify.com/v1/geocode/autocomplete",
      {
        params: {
          text: q,
          limit: 6,
          format: "geojson",
          apiKey: process.env.GEOAPIFY_API_KEY,
        },
      }
    );

    res.json(response.data);
  } catch (err) {
    console.error("Autocomplete error:", err.message);
    res.status(500).json({ features: [] });
  }
};
