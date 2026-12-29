import {readFileSync} from 'node:fs'

const read = name => readFileSync(new URL('./web/' + name, import.meta.url), 'utf8')
const template = read('page.html'), css = read('styles.css'), js = read('app.client.js')

export const page = template.replace('/*CSS*/', () => css).replace('/*JS*/', () => js)
