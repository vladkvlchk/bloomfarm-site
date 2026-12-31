/** Every link to the app on the page and in the agent prompt starts here. */
export const repoUrl = "https://github.com/vladkvlchk/bloomfarm";

/** GitHub sends this address to the newest release. */
export const downloadUrl = `${repoUrl}/releases/latest`;

/** The page's own address, for link previews. Vercel fills in the second one during its builds. */
export const siteUrl =
  process.env.SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:4321");
