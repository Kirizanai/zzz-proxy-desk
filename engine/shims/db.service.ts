// The Enka parser asks the DB for reference agents / W-Engines; we answer from memory.
export class DbService {
  agents: any[] = [];
  wengines: any[] = [];
  async getAllAgents() { return this.agents; }
  async getAllWEngines() { return this.wengines; }
}
