import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";
export async function temporaryDatabase() {
  const db = await MongoMemoryServer.create({ binary: { version: "7.0.24" } });
  await mongoose.connect(db.getUri());
  return async () => {
    await mongoose.disconnect();
    await db.stop();
  };
}
