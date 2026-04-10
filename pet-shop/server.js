const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] || 'application/octet-stream';
}

const server = http.createServer((req, res) => {
  // API routes
  if (req.url === '/api/products') {
    const productsPath = path.join(DATA_DIR, 'products.json');
    fs.readFile(productsPath, 'utf8', (err, data) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Failed to load products' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(data);
    });
    return;
  }

  // Static file serving
  let filePath = path.join(PUBLIC_DIR, req.url === '/' ? 'index.html' : req.url);
  
  // Security: prevent directory traversal
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h1>404 - 页面未找到</h1>');
      } else {
        res.writeHead(500);
        res.end('Server Error');
      }
      return;
    }

    res.writeHead(200, { 'Content-Type': getMimeType(filePath) });
    res.end(data);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n========================================`);
  console.log(`  🐾 宠物优品 服务已启动!`);
  console.log(`  📍 访问地址: http://localhost:${PORT}`);
  console.log(`  📂 静态目录: ${PUBLIC_DIR}`);
  console.log(`  📊 API 接口: http://localhost:${PORT}/api/products`);
  console.log(`========================================\n`);
});

// Handle graceful shutdown - ignore signals to keep server running
// process.on('SIGTERM', () => {
//   console.log('收到 SIGTERM 信号，正在关闭服务器...');
//   server.close(() => {
//     console.log('服务器已关闭');
//     process.exit(0);
//   });
// });

// process.on('SIGINT', () => {
//   console.log('\n收到 SIGINT 信号，正在关闭服务器...');
//   server.close(() => {
//     console.log('服务器已关闭');
//     process.exit(0);
//   });
// });
