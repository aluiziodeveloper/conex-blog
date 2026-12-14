import { HashProvider } from './hash.provider'

describe('HashProvider', () => {
  const hashProvider = new HashProvider()

  test('should hash a password in the salt:hash format', async () => {
    const hashed = await hashProvider.hash('12345678')

    const [salt, hash] = hashed.split(':')
    expect(salt).toMatch(/^[0-9a-f]{32}$/)
    expect(hash).toMatch(/^[0-9a-f]{128}$/)
  })

  test('should use a random salt for each hash', async () => {
    const first = await hashProvider.hash('12345678')
    const second = await hashProvider.hash('12345678')

    expect(first).not.toBe(second)
  })

  test('should accept the right password', async () => {
    const hashed = await hashProvider.hash('12345678')

    await expect(hashProvider.compare('12345678', hashed)).resolves.toBe(true)
  })

  test('should refuse a wrong password', async () => {
    const hashed = await hashProvider.hash('12345678')

    await expect(hashProvider.compare('87654321', hashed)).resolves.toBe(false)
  })

  test('should refuse any password against an empty hash', async () => {
    await expect(hashProvider.compare('', '')).resolves.toBe(false)
    await expect(hashProvider.compare('12345678', '')).resolves.toBe(false)
  })
})
