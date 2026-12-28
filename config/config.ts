type Settings = {
  BACKEND_URL: string;
  Secret_Key: string;
};

// Settings that only the server side of this app may read. In the browser they are empty,
// because the live app is built without them.
async function loadConfig(): Promise<Settings> {
  return {
    BACKEND_URL: process.env.NEXT_PUBLIC_BACKEND_URL || "",
    Secret_Key: process.env.Secret_Key || "",
  };
}

export default loadConfig;
