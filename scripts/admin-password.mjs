import { readFile, writeFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'

const envPath = new URL('../.env', import.meta.url)

function promptPassword() {
  return new Promise((resolve, reject) => {
    process.stdout.write('Admin password: ')
    process.stdin.setEncoding('utf8')
    process.stdin.setRawMode(true)
    process.stdin.resume()

    let password = ''
    const cleanup = () => {
      process.stdin.removeListener('data', onData)
      process.stdin.setRawMode(false)
      process.stdin.pause()
    }
    const onData = (chunk) => {
      if (chunk === '\r' || chunk === '\n') {
        cleanup()
        process.stdout.write('\n')
        resolve(password)
        return
      }
      if (chunk === '\u0003') {
        cleanup()
        reject(new Error('Cancelled.'))
        return
      }
      if (chunk === '\u007f' || chunk === '\b') {
        password = password.slice(0, -1)
        return
      }
      password += chunk
    }
    process.stdin.on('data', onData)
  })
}

const password = await promptPassword()
if (password.length < 12) {
  throw new Error('Admin password must be at least 12 characters.')
}

let env = ''
try {
  env = await readFile(envPath, 'utf8')
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}

const setValue = (source, key, value) => {
  const line = `${key}=${value}`
  const pattern = new RegExp(`^${key}=.*$`, 'm')
  return pattern.test(source)
    ? source.replace(pattern, line)
    : `${source.trimEnd()}${source ? '\n' : ''}${line}\n`
}

env = setValue(env, 'ADMIN_PASSWORD', JSON.stringify(password))
env = setValue(env, 'ADMIN_SESSION_SECRET', randomBytes(32).toString('hex'))
await writeFile(envPath, env)
console.log('Admin credentials saved to .env. Never commit this file.')
