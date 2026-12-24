export function quickDemoEnabled() {
  return process.env.VIBEKIT_DEMO_MODE === "true"
    || (process.env.NODE_ENV === "development" && !process.env.DATABASE_URL);
}
