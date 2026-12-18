// Node 版本前置校验：低于 20.10 时给出可直接照做的提示，而不是抛 Prisma / Vite 的栈
const MIN_MAJOR = 20
const MIN_MINOR = 10

const [major, minor] = process.versions.node.split('.').map(Number)
if (major < MIN_MAJOR || (major === MIN_MAJOR && minor < MIN_MINOR)) {
  console.error('')
  console.error(`[钱塘流物] Node 版本过低：当前 v${process.versions.node}，需要 v${MIN_MAJOR}.${MIN_MINOR} 或更高。`)
  console.error(`        安装 Node ${MIN_MAJOR} LTS：https://nodejs.org/zh-cn/download`)
  console.error(`        用 nvm 的同学：nvm install ${MIN_MAJOR} && nvm use ${MIN_MAJOR}`)
  console.error('        切换版本后重新执行 npm ci。')
  console.error('')
  process.exit(1)
}
