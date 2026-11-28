// 把 three.js 的浏览器构建拷进渲染层（歌单星图用）。升级 three 后重跑：node scripts/vendor-three.js
// 用的是能直接 <script> 引入的 three.min.js（r159 是最后还带它的版本线），
// 顺手去掉文件开头那句“这个构建已弃用”的 console.warn，免得每次打开星图都刷一行警告。
const fs = require('fs')
const path = require('path')

const packageDir = path.join(__dirname, '..', 'node_modules', 'three')
const targetDir = path.join(__dirname, '..', 'src', 'renderer', 'vendor')
const { version } = JSON.parse(fs.readFileSync(path.join(packageDir, 'package.json'), 'utf8'))

const source = fs.readFileSync(path.join(packageDir, 'build', 'three.min.js'), 'utf8')
// 原文件是 console.warn('…'),function(){…}(…) 一整个逗号表达式，所以把警告换成 0 而不是直接删
const stripped = source.replace(/^console\.warn\('[^']*'\),/, '0,')
if (stripped === source) {
  console.warn('没找到开头的弃用警告，原样拷贝')
}

fs.mkdirSync(targetDir, { recursive: true })
fs.writeFileSync(
  path.join(targetDir, 'three.min.js'),
  `/* three.js ${version} - MIT - https://threejs.org - 由 scripts/vendor-three.js 生成，不要手改 */\n${stripped}`
)
fs.copyFileSync(path.join(packageDir, 'LICENSE'), path.join(targetDir, 'three.LICENSE.txt'))
console.log(`three ${version} -> src/renderer/vendor/three.min.js`)
