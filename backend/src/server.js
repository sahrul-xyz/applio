import app from "./app.js";
import { env } from "./config/environment.js";

app.listen(env.port, () => {
  console.log(`Applio backend listening on http://localhost:${env.port}`);
});
