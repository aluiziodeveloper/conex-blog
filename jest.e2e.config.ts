import type { Config } from 'jest'
import { pathsToModuleNameMapper } from 'ts-jest'
import ts from 'typescript'

const { config: tsconfig } = ts.readConfigFile('./tsconfig.json', path =>
  ts.sys.readFile(path),
)
const paths = tsconfig?.compilerOptions?.paths ?? {}

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
    ...pathsToModuleNameMapper(paths, { prefix: '<rootDir>/' }),
  },
  testRegex: '.*\\.e2e-spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  collectCoverageFrom: ['src/**/*.(t|j)s'],
  coverageDirectory: './coverage',
  testEnvironment: 'node',
  // the e2e beforeAll runs the test migrations and boots the app: 5 s is too little on a busy machine
  testTimeout: 30000,
}

export default config
