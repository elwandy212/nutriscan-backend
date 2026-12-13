import "dotenv/config";
import { app } from "./app";
import { client } from "./db";

const port = Number(process.env.PORT ?? 3000);

app.onStop(async () => {
  await client.end();
});

app.listen(port, ({ hostname, port }) => {
  console.log(`NutriScan API running at http://${hostname}:${port}`);
});
