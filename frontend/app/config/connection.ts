const server = process.env.NEXT_PUBLIC_SERVER_URL?.trim().replace(/\/+$/, "");

export const backendConfig = { server };