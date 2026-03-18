import { Command } from "commander";
import express from "express";
import fs from "fs";

const program = new Command();

program.name("caching-proxy").description("caching proxy").version("0.0.0");

program
  .command("caching-proxy")
  .description("start caching proxy server")
  .option("--port, -p <number>", "port number")
  .option("--origin, -o <string>", "origin server")
  .action(async (options) => {
    const port = options.port ?? 3000;
    const origin = options.origin ?? "https://dummyjson.com";

    const app = express();

    let cache = new Map();
    const raw = fs.readFileSync("cache.json", "utf-8");
    if (raw.trim()) {
      const data = JSON.parse(raw);
      cache = new Map(Object.entries(data));
    }

    app.use(async (req, res) => {
      const url = `${origin}${req.url}`;

      if (cache.has(url)) {
        res.set("X-Cache", "HIT");
        console.log("Cache hit");

        res.json(cache.get(url));
      } else {
        res.set("X-Cache", "MISS");
        console.log("Cache miss");

        const response = await fetch(url);
        const data = await response.json();

        cache.set(url, data);
        fs.writeFileSync(
          "cache.json",
          JSON.stringify(Object.fromEntries(cache)),
        );

        res.json(data);
      }
    });

    app.listen(port, () => {
      console.log(`Proxy server started on port: ${port}`);
      console.log(`Forwarding requests to ${origin}`);
    });
  });

program
  .command("clear-cache")
  .description("clear cache")
  .action(() => {
    fs.writeFileSync("cache.json", "");
  });

program.parse();
