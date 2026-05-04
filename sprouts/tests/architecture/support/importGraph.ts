import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, extname, join, relative, resolve } from 'node:path'

export interface ImportEdge {
  from: string
  specifier: string
  resolved: string | null
  external: boolean
}

export interface ImportGraph {
  files: string[]
  edges: ImportEdge[]
}

interface ScanImportGraphOptions {
  projectRoot?: string
}

const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.js', '.mjs', '.vue']
const IMPORT_PATTERN = /(?:import\s+[^'"`]*?\sfrom\s*|export\s+[^'"`]*?\sfrom\s*|import\s*\()\s*['"`]([^'"`]+)['"`]/g

export function scanImportGraph(rootDir: string, options: ScanImportGraphOptions = {}): ImportGraph {
  const absoluteRoot = resolve(rootDir)
  const projectRoot = resolve(options.projectRoot ?? absoluteRoot)
  const files = listSourceFiles(absoluteRoot)

  return {
    files: files.map((file) => toProjectPath(projectRoot, file)),
    edges: files.flatMap((file) => {
      const from = toProjectPath(projectRoot, file)
      return extractImportSpecifiers(readFile(file)).map((specifier) => {
        const resolved = resolveImportSpecifier(specifier, file, projectRoot)
        return {
          from,
          specifier,
          resolved: resolved ? toProjectPath(projectRoot, resolved) : null,
          external: !isProjectImport(specifier)
        }
      })
    })
  }
}

function listSourceFiles(rootDir: string): string[] {
  const entries = readdirSync(rootDir, { withFileTypes: true })
  return entries.flatMap((entry) => {
    const absolutePath = join(rootDir, entry.name)
    if (entry.isDirectory()) return listSourceFiles(absolutePath)
    if (!SOURCE_EXTENSIONS.includes(extname(entry.name))) return []
    return [absolutePath]
  })
}

function readFile(file: string) {
  return readFileSync(file, 'utf8')
}

function extractImportSpecifiers(source: string): string[] {
  return Array.from(source.matchAll(IMPORT_PATTERN), (match) => match[1])
}

function resolveImportSpecifier(specifier: string, fromFile: string, projectRoot: string): string | null {
  if (specifier.startsWith('.')) {
    return resolveProjectFile(resolve(dirname(fromFile), specifier))
  }
  if (specifier.startsWith('@/')) {
    return resolveProjectFile(resolve(projectRoot, 'src', specifier.slice(2)))
  }
  return null
}

function resolveProjectFile(basePath: string): string | null {
  const direct = resolveKnownPath(basePath)
  if (direct) return direct

  for (const extension of SOURCE_EXTENSIONS) {
    const withExtension = resolveKnownPath(`${basePath}${extension}`)
    if (withExtension) return withExtension
  }

  for (const extension of SOURCE_EXTENSIONS) {
    const indexPath = resolveKnownPath(join(basePath, `index${extension}`))
    if (indexPath) return indexPath
  }

  return null
}

function resolveKnownPath(path: string): string | null {
  if (!existsSync(path)) return null
  return statSync(path).isFile() ? path : null
}

function toProjectPath(projectRoot: string, file: string): string {
  return relative(projectRoot, file).split('\\').join('/')
}

function isProjectImport(specifier: string): boolean {
  return specifier.startsWith('.') || specifier.startsWith('@/')
}
