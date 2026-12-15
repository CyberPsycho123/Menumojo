import { ImageResponse } from "next/og";

export const alt = "MenuMojo — discover good food near you";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage(): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          alignItems: "center",
          background:
            "radial-gradient(circle at 85% 12%, #f1c8a9 0, transparent 34%), linear-gradient(135deg, #fffdf9 0%, #f7f2e9 100%)",
          color: "#29251f",
          display: "flex",
          height: "100%",
          justifyContent: "space-between",
          padding: "76px",
          width: "100%",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 760 }}>
          <div
            style={{
              alignItems: "center",
              color: "#df6044",
              display: "flex",
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: 4,
            }}
          >
            GOOD FOOD, GOOD MOOD
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 92,
              fontWeight: 700,
              letterSpacing: -6,
              lineHeight: 1.02,
              marginTop: 32,
            }}
          >
            Find your next
          </div>
          <div
            style={{
              color: "#df6044",
              display: "flex",
              fontFamily: "serif",
              fontSize: 104,
              fontStyle: "italic",
              letterSpacing: -5,
              lineHeight: 1.05,
            }}
          >
            favorite bite.
          </div>
          <div
            style={{
              color: "#766c60",
              display: "flex",
              fontSize: 28,
              marginTop: 30,
            }}
          >
            Explore neighborhood restaurants with MenuMojo
          </div>
        </div>
        <div
          style={{
            alignItems: "center",
            background: "#df6044",
            borderRadius: 30,
            color: "white",
            display: "flex",
            fontSize: 72,
            fontWeight: 700,
            height: 140,
            justifyContent: "center",
            width: 140,
          }}
        >
          M
        </div>
      </div>
    ),
    size,
  );
}
