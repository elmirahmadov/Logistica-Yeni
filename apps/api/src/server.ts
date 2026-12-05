import path from "path";
import dotenv from "dotenv";
import { createApp } from "./app";

dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config();

const port = Number(process.env.PORT ?? 4000);
createApp().listen(port, () => {
  console.log(`Logis API ${port}`);
});
