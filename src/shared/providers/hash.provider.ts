import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: string,
  keylen: number,
) => Promise<Buffer>

const KEY_LENGTH = 64

export class HashProvider {
  async hash(password: string): Promise<string> {
    const salt = randomBytes(16).toString('hex')
    const derivedKey = await scryptAsync(password, salt, KEY_LENGTH)
    return `${salt}:${derivedKey.toString('hex')}`
  }

  async compare(password: string, hashed: string): Promise<boolean> {
    const [salt, hash] = hashed.split(':')
    if (!salt || !hash) {
      return false
    }
    const storedKey = Buffer.from(hash, 'hex')
    if (storedKey.length !== KEY_LENGTH) {
      return false
    }
    const derivedKey = await scryptAsync(password, salt, KEY_LENGTH)
    return timingSafeEqual(storedKey, derivedKey)
  }
}
