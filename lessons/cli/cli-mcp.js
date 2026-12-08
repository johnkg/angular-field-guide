AFG.lesson({
  id: 'cli-mcp',
  lead: '<code>ng mcp</code> starts the Angular CLI as an <b>MCP server</b> (Model Context Protocol). Your editor\'s AI agent then gets named tools such as <code>list_projects</code>, <code>run_target</code> and <code>search_documentation</code>, so it doesn\'t have to guess shell commands. You register it once in the editor\'s MCP config.',
  why: 'An agent without it guesses: it greps <code>angular.json</code>, runs <code>ng serve</code> and hangs on a process that never exits, or writes code in a style the docs dropped three versions ago. With the CLI\'s tools it reads the real project list, runs tests headless and without watch mode, and searches docs for <i>your</i> major version. Read-only and local-only flags limit what it may touch.',

  visual: {
    interval: 3000,
    steps: [
      { caption: 'Run by hand in a terminal, <code>ng mcp</code> only prints the config snippet to paste into your editor and exits (output trimmed).', title: 'shop',
        meters: [{ label: 'tools registered', value: 0, tone: 'warn' }],
        add: [{ t: 'cmd', text: 'ng mcp' }, { t: 'out', text: 'To start using the Angular CLI MCP Server, add this configuration to your host:' },
          { t: 'dim', text: '{ "mcpServers": { "angular-cli": { "command": "npx", "args": ["-y", "@angular/cli", "mcp"] } } }' },
          { t: 'dim', text: 'Exact configuration may differ depending on the host.' }] },
      { caption: 'The editor launches it over stdio; the agent\'s mandatory first call is <code>list_projects</code> (tool calls and results below are samples).',
        meters: [{ label: 'tools registered', value: 9, tone: 'good' }],
        add: [{ t: 'dim', text: '[editor] npx -y @angular/cli mcp   (stdio)' }, { t: 'cmd', text: 'call list_projects {}' },
          { t: 'out', text: '← workspace C:/src/shop · projects: shop (application), ui-kit (library)' },
          { t: 'out', text: '← shop: builder @angular/build:application · unitTestFramework vitest · prefix app' }] },
      { caption: 'Before writing code it loads the version-matched coding rules and looks up an API in the docs for v22, not whatever its training data remembers.',
        add: [{ t: 'cmd', text: 'call get_best_practices { workspacePath: "C:/src/shop" }' }, { t: 'out', text: '← Angular best practices (v22): standalone, signals, OnPush, @if/@for, inject() ...' },
          { t: 'cmd', text: 'call search_documentation { query: "httpResource", version: 22 }' }, { t: 'out', text: '← searchedVersion 22 · "httpResource" https://angular.dev/api/common/http/httpResource' }] },
      { caption: 'To check its edit it calls <code>run_target</code>: tests run headless with watch off, so the call returns a result instead of hanging.',
        add: [{ t: 'cmd', text: 'call run_target { project: "shop", target: "test" }' }, { t: 'ok', text: '← status: success · Tests  48 passed (48)' },
          { t: 'cmd', text: 'call run_target { project: "shop", target: "build" }' }, { t: 'ok', text: '← status: success · outputPath dist/shop' }] },
      { caption: 'Restart it with <code>--read-only --local-only</code> and only 5 tools are left: nothing that edits, runs targets, starts servers or goes online.',
        meters: [{ label: 'tools registered', value: 5, tone: 'good' }],
        add: [{ t: 'dim', text: '[editor] npx -y @angular/cli mcp --read-only --local-only' },
          { t: 'out', text: 'tools: ai_tutor, devserver_wait_for_build, get_best_practices, list_projects, onpush_zoneless_migration' },
          { t: 'cmd', text: 'call run_target { project: "shop", target: "build" }' }, { t: 'err', text: '← run_target is not registered on this server' }] }
    ]
  },

  code: [
    { label: '.vscode/mcp.json', lang: 'json', src: `{
  "servers": {
    "angular-cli": {
      "command": "npx",
      "args": ["-y", "@angular/cli", "mcp"]
    }
  }
}` },
    { label: '.cursor/mcp.json (most other hosts)', lang: 'json', src: `{
  "mcpServers": {
    "angular-cli": {
      "command": "npx",
      "args": ["-y", "@angular/cli", "mcp"]
    }
  }
}` },
    { label: 'Locked down', lang: 'json', src: `{
  "mcpServers": {
    "angular-cli": {
      "command": "npx",
      "args": [
        "-y", "@angular/cli", "mcp",
        "--read-only",            // only tools that don't change the project
        "--local-only",           // only tools that need no internet
        "--root", "C:/src/shop"   // v22.2+: limit file access to this folder (repeatable)
      ]
    }
  }
}` },
    { label: 'v22 tool list', lang: 'sh', src: `# default tools in @angular/cli 22.1+ (r = read-only, net = needs internet)
ai_tutor                    r
get_best_practices          r
list_projects               r
search_documentation        r   net
onpush_zoneless_migration   r
devserver_start                 starts ng serve in the background
devserver_wait_for_build    r
devserver_stop
run_target                      build, test, lint, e2e, any target

# gone in v22: find_examples, and the experimental
# build / test / e2e / modernize tools (run_target replaces them)` }
  ],

  commands: [
    { cmd: 'ng mcp', why: 'In a terminal it only prints the config snippet. It starts serving only when a host launches it without a terminal (over stdio), so running it by hand never leaves a server process behind.' },
    { cmd: 'npx -y @angular/cli mcp', why: 'The command your editor config runs. <code>npx -y</code> uses the project\'s installed CLI when there is one, so the tools match your Angular major.' },
    { cmd: 'npx -y @angular/cli mcp --read-only', why: 'Leaves out <code>run_target</code> and <code>devserver_start</code>/<code>devserver_stop</code>. Good for a review or question-answering agent that should never build, test or start a server.' },
    { cmd: 'npx -y @angular/cli mcp --local-only', why: 'Leaves out <code>search_documentation</code>, the only tool that goes online. Use it on air-gapped machines or where code questions must not leave the network.' },
    { cmd: 'npx -y @angular/cli mcp --root ./apps --root ./libs', why: 'v22.2+: limits which folders the server may read and search for workspaces. In a monorepo that keeps the agent out of unrelated code.' },
    { cmd: 'ng generate ai-config --tool vscode', why: 'Writes the rules file (<code>AGENTS.md</code>, or <code>CLAUDE.md</code> / <code>GEMINI.md</code> for those tools) plus this MCP server config (<code>.vscode/mcp.json</code>, <code>.cursor/mcp.json</code>, <code>.mcp.json</code> …) in one step. The rules tell the agent what to follow, the server gives it tools to act with.' }
  ],

  tips: [
    'Commit the MCP config file (<code>.vscode/mcp.json</code> and so on) to the repo. <b>Why:</b> every teammate\'s agent then gets the same tools and flags. An agent without them falls back to guessing shell commands.',
    'Give agents <code>run_target</code> rather than shell access for build and test. <b>Why:</b> for the official builders it runs tests headless with watch off and returns the output path. Agent-driven <code>ng test</code> in a shell often hangs in watch mode until it times out.',
    'Let <code>list_projects</code> tell the agent the test framework. <b>Why:</b> it reports Jasmine, Jest or Vitest per project. Otherwise agents write <code>jasmine.createSpy</code> into a Vitest project, or <code>vi.fn()</code> into a Karma one.',
    'Use <code>onpush_zoneless_migration</code> for zoneless work. <b>Why:</b> it returns one change at a time for a file or folder. The agent applies it, runs the tests and asks again, so a large migration doesn\'t land as one unreviewable diff.'
  ],

  gotcha: 'Blog posts from v20/v21 tell you to add <code>-E build</code>, <code>-E modernize</code> or to use <code>find_examples</code>. Those tools are gone in v22: <code>run_target</code> replaced build/test/e2e (on by default since 22.1), and unknown <code>-E</code> names only log "Unknown experimental tool" and are ignored. Check the tool list on <a href="https://angular.dev/ai/mcp" target="_blank" rel="noopener">angular.dev/ai/mcp</a> for your version instead.',

  quiz: [
    { q: 'You type ng mcp in a terminal. What happens?', options: ['A server starts on port 4200', 'It prints the editor config snippet and exits', 'It opens a chat with an AI model', 'It installs an editor extension'], answer: 1, why: 'Run interactively (in a terminal), it only prints setup instructions. It serves MCP over stdio only when a host launches it without a terminal.' },
    { q: 'An agent should answer questions about the code but never build, test or start servers. Which flag fits?', options: ['--local-only', '--root', '-E all', '--read-only'], answer: 3, why: '--read-only registers only tools marked read-only, which leaves out run_target and devserver_start/stop. --local-only is about network access, not writes.' },
    { q: 'In v22, which tool runs a project\'s build or test target?', options: ['run_target', 'build', 'modernize', 'find_examples'], answer: 0, why: 'v22 replaced the separate experimental build/test/e2e tools with run_target, and made it a default tool in 22.1.' }
  ]
});
