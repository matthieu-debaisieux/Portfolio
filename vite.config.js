import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import { readdirSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'

const root = import.meta.dirname

// Toutes les pages HTML du site (racine + sous-dossiers des projets/stages)
const pageDirs = ['.', 'page projet', 'page stage']
const input = Object.fromEntries(
  pageDirs.flatMap((dir) =>
    readdirSync(resolve(root, dir))
      .filter((file) => file.endsWith('.html'))
      .map((file) => {
        const name = (dir === '.' ? file : `${dir}/${file}`).replace(/\.html$/, '')
        return [name, resolve(root, dir, file)]
      })
  )
)

export default defineConfig({
  // Chemins relatifs : le site fonctionne à la racine d'un domaine comme dans un sous-dossier
  base: './',
  plugins: [
    tailwindcss(),
  ],
  build: {
    rollupOptions: { input },
  },
})
