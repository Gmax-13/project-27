export interface Chapter { verses: { n: number; text: string; poem: boolean }[] }
export interface GitHubDay { date: string; level: number; count: number }
/** A picture as base64. */
export interface Picture { type: string; data: string }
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
  askClaude(system: string, prompt: string, schema: object, picture?: Picture): Promise<unknown>
  /** Used only when an optional extra is installed. */
  extra(name: string, ...args: unknown[]): Promise<any>
  openPicture(): Promise<Picture | null>
  saveFile(name: string, bytes: Uint8Array): Promise<boolean>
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
