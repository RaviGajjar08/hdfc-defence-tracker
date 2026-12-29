import {createServer} from 'node:http'
import {privateDashboard} from './src/router.js'

const port = Number(process.env.PORT) || 3000

// Data sites may reject requests without a browser User-Agent
const realFetch = globalThis.fetch
globalThis.fetch = (url, options = {}) => {
  const headers = new Headers(options.headers)
  if (!headers.has('user-agent')) headers.set('user-agent', 'Mozilla/5.0')
  return realFetch(url, {...options, headers})
}

createServer(async (req, res) => {
  try {
    const host = req.headers.host || ''
    // Only this computer's own browser address is accepted
    if (![`localhost:${port}`, `127.0.0.1:${port}`].includes(host)) { res.writeHead(403); return res.end('Forbidden') }
    if (req.method !== 'GET') { res.writeHead(405); return res.end('Method not allowed') }
    const result = await privateDashboard.fetch(new Request(`http://${host}${req.url}`))
    const headers = Object.fromEntries(result.headers)
    headers['cache-control'] = 'no-store'
    const body = Buffer.from(await result.arrayBuffer())
    res.writeHead(result.status, headers)
    res.end(body)
  } catch (error) {
    console.error(error.message)
    res.writeHead(500)
    res.end('Server error')
  }
}).listen(port, '127.0.0.1', () => console.log(`Open http://localhost:${port}`))
