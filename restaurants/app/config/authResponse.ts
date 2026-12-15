export type AuthResponse = { success?: boolean; message?: string; exists?: boolean };

export async function readAuthResponse(response: Response, action: string): Promise<AuthResponse> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    if (response.status === 404) {
      throw new Error(`The owner ${action} endpoint was not found. Restart the backend and confirm it is running on port 5000.`);
    }
    throw new Error("The backend returned a web page instead of JSON. Check NEXT_PUBLIC_SERVER_URL in restaurants/.env.local, then restart the backend and restaurant app.");
  }

  try {
    return await response.json() as AuthResponse;
  } catch {
    throw new Error("The backend response could not be read. Restart the backend and try again.");
  }
}
