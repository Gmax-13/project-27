import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { Picture } from '../src/planner'

const find = () => [process.env.PLANNER_CLAUDE, path.join(os.homedir(), '.local', 'bin', 'claude.exe'), ...(process.env.PATH ?? '').split(path.delimiter).map(d => path.join(d, 'claude.exe'))].find(f => f && fs.existsSync(f))

/**
 * Asks Claude through the Claude Code program on this PC, using the account signed in there.
 * It runs with no tools, settings or saved session: text in, JSON out.
 */
export function askClaude(system: string, prompt: string, schema: object, cwd: string, picture?: Picture): Promise<unknown> {
  const exe = find()
  if (!exe) return Promise.reject(new Error('Claude Code isn’t installed on this PC.'))
  // A key or parent session in the environment would be used instead of the login.
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(ANTHROPIC_|CLAUDECODE$|CLAUDE_CODE_)/.test(k)))
  return new Promise((ok, fail) => {
    const p = spawn(exe, ['-p', '--model', 'opus', '--effort', 'medium', ...(picture ? ['--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose'] : ['--output-format', 'json']), '--json-schema', JSON.stringify(schema), '--tools', '', '--safe-mode', '--strict-mcp-config', '--no-session-persistence', '--system-prompt', system], { cwd, env, windowsHide: true })
    let out = '', err = ''
    const timer = setTimeout(() => { p.kill(); fail(new Error('Claude took too long to answer.')) }, 150_000)
    p.stdout.setEncoding('utf8').on('data', d => (out += d)); p.stderr.setEncoding('utf8').on('data', d => (err += d))
    p.on('error', e => { clearTimeout(timer); fail(e) })
    p.on('close', () => {
      clearTimeout(timer)
      try {
        // With a picture the answer is the last of several lines.
        const r = picture ? out.split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l)).findLast(x => x.type === 'result') : JSON.parse(out)
        if (r.is_error || !r.structured_output) {
          const why = String(r.result ?? '')
          return fail(new Error(/log ?in|auth|expired|401/i.test(why) ? 'Claude Code is signed out. Open a terminal, run “claude” and sign in again.' : /limit/i.test(why) ? `Your Claude plan’s limit was reached. ${why}`.slice(0, 200) : why.slice(0, 200) || 'Claude gave no answer.'))
        }
        ok(r.structured_output)
      } catch { fail(new Error(err.trim().slice(0, 200) || 'Claude gave an answer the planner couldn’t read.')) }
    })
    p.stdin.on('error', () => {}); p.stdin.end(picture ? JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: picture.type, data: picture.data } }, { type: 'text', text: prompt }] } }) + '\n' : prompt)
  })
}
