// Make /admin a real page: copy the built app shell to dist/admin/index.html,
// so the host serves it directly (no rewrite rules needed).
import { mkdirSync, copyFileSync } from 'node:fs'
mkdirSync('dist/admin', { recursive: true })
copyFileSync('dist/index.html', 'dist/admin/index.html')
console.log('admin page: dist/admin/index.html')
