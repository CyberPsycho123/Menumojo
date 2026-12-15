
import { Client, Account } from "appwrite";

const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT;
const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID;

if (!endpoint || !projectId) {
  throw new Error("Appwrite environment variables are missing");
}

const client = new Client()
client.setEndpoint(endpoint)
client.setProject(projectId);

const account = new Account(client);
export { account };