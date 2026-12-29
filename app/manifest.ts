import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GatePass",
    short_name: "GatePass",
    description: "QR attendance for school and organization events",
    start_url: "/login",
    display: "standalone",
    background_color: "#f3f1ea",
    theme_color: "#12102e",
    icons: [{ src: "/logo.png", sizes: "any", type: "image/png" }],
  };
}
