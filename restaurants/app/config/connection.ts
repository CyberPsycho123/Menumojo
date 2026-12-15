const configuredServer = process.env.NEXT_PUBLIC_SERVER_URL?.trim().replace(/\/+$/, "");
const server = configuredServer || (process.env.NODE_ENV === "development" ? "http://localhost:5000" : "");

export const backendConfig = { server };
