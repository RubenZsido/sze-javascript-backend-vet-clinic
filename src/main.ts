import express from "express";

export function createApp(): express.Express {
  const app = express();
  app.use(express.json());
  return app;
}

if (process.env.NODE_ENV !== "test") {
  const port = Number(process.env.PORT ?? 3000);
  createApp().listen(port, () => {
    console.log(`Vet clinic API listening on port ${port}`);
  });
}
