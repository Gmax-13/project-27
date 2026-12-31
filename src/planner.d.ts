export interface Chapter { verses: { n: number; text: string; poem: boolean }[] }
export interface GitHubDay { date: string; level: number; count: number }
export interface PlannerBridge {
  load(): Promise<{ candidates: string[]; note?: string }>
  save(json: string): Promise<void>
  saveNow(json: string): void
  addPhotos(many: boolean): Promise<string[]>
  openIcs(): Promise<string | null>
  exportBackup(json: string): Promise<boolean>
  importBackup(): Promise<string | null>
  night(on: boolean): void
  chapter(book: string, n: number): Promise<Chapter>
  contributions(user: string): Promise<GitHubDay[]>
  askClaude(system: string, prompt: string, schema: object): Promise<unknown>
  saveVideo(name: string, bytes: Uint8Array): Promise<boolean>
  diary: {
    exists(): Promise<boolean>
    create(pass: string): Promise<void>
    unlock(pass: string): Promise<string | null>
    save(json: string): Promise<void>
    change(old: string, next: string): Promise<boolean>
    lock(): Promise<void>
  }
}
declare global { interface Window { planner: PlannerBridge } }
