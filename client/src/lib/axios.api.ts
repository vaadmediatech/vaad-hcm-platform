import { env } from "@/lib/env";
import axios from "axios";

export const api = axios.create({
  baseURL: env.apiURL,
  timeout: 10000,

});

// File uploads can take far longer than the default 10s on slow connections.
export const UPLOAD_TIMEOUT_MS = 5 * 60 * 1000;