import { rm } from "node:fs/promises";
import { type FullConfig } from "@playwright/test";

export default async function teardown(config: FullConfig) {
  const directory = config.metadata.testDirectory as string;
  await rm(directory, { force: true, recursive: true });
}
