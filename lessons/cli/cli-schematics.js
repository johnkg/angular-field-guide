AFG.lesson({
  id: 'cli-schematics',
  lead: 'A <b>schematic</b> is a function (a <code>Rule</code>) that edits a virtual file <code>Tree</code>. Nothing touches the disk until the whole rule succeeds, which is why <code>--dry-run</code> can show you the result. A <b>builder</b> is the other half: a function behind <code>ng run project:target</code>. With both, the "how we add a feature here" checklist becomes one command.',
  why: 'Team conventions written in a wiki drift: one feature forgets the lazy route, another forgets the test, a third uses last year\'s folder layout. A schematic encodes the convention once. Every <code>ng g acme:feature</code> produces the same files and edits the same route table. A change to the convention is one pull request to the schematic, not a hunt through every feature someone made by hand.',

  visual: {
    interval: 2800,
    steps: [
      { caption: 'Scaffold a schematics package with the devkit CLI: a collection, one blank schematic and a spec (output is a sample).', title: 'acme-tools',
        files: ['+ acme-tools/package.json', '+ acme-tools/tsconfig.json', '+ acme-tools/src/collection.json', '+ acme-tools/src/acme-tools/index.ts', '+ acme-tools/src/acme-tools/index_spec.ts'],
        add: [{ t: 'cmd', text: 'npm install -g @angular-devkit/schematics-cli' }, { t: 'cmd', text: 'schematics blank --name=acme-tools' },
          { t: 'ok', text: 'CREATE acme-tools/src/collection.json (233 bytes)' }, { t: 'ok', text: 'CREATE acme-tools/src/acme-tools/index.ts (318 bytes)' },
          { t: 'ok', text: 'CREATE acme-tools/package.json (577 bytes)' }] },
      { caption: 'Write the <code>feature</code> rule plus its templates, then compile; run against a local path, the schematics CLI is a dry run by default.',
        files: ['acme-tools/package.json', '~ acme-tools/src/collection.json', '+ acme-tools/src/feature/index.ts', '+ acme-tools/src/feature/schema.json', '+ acme-tools/src/feature/files/__name@dasherize__.ts.template', '+ acme-tools/src/feature/files/__name@dasherize__.spec.ts.template'],
        add: [{ t: 'cmd', text: 'npm run build' }, { t: 'ok', text: '> tsc -p tsconfig.json' },
          { t: 'cmd', text: 'schematics .:feature --name=orders' }, { t: 'dim', text: 'CREATE src/app/orders/orders.ts (214 bytes)' }, { t: 'dim', text: 'CREATE src/app/orders/orders.spec.ts (402 bytes)' },
          { t: 'warn', text: 'Dry run enabled by default in debug mode. No files written to disk.' }] },
      { caption: 'In the app, install the package and preview with <code>ng g</code>: the new files and the edit to <code>app.routes.ts</code>, still with nothing written.', title: 'shop',
        files: ['package.json', 'angular.json', 'src/app/app.routes.ts'],
        add: [{ t: 'cmd', text: 'npm install --save-dev ../acme-tools' }, { t: 'cmd', text: 'ng g acme-tools:feature orders --dry-run' },
          { t: 'ok', text: 'CREATE src/app/orders/orders.ts (214 bytes)' }, { t: 'ok', text: 'CREATE src/app/orders/orders.spec.ts (402 bytes)' },
          { t: 'ok', text: 'UPDATE src/app/app.routes.ts (318 bytes)' }, { t: 'warn', text: 'NOTE: The "--dry-run" option means no changes were made.' }] },
      { caption: 'Run it for real: the same three changes land on disk together, or none do if the rule throws.',
        files: ['package.json', 'angular.json', '+ src/app/orders/orders.ts', '+ src/app/orders/orders.spec.ts', '~ src/app/app.routes.ts'],
        add: [{ t: 'cmd', text: 'ng g acme-tools:feature orders' }, { t: 'ok', text: 'CREATE src/app/orders/orders.ts (214 bytes)' },
          { t: 'ok', text: 'CREATE src/app/orders/orders.spec.ts (402 bytes)' }, { t: 'ok', text: 'UPDATE src/app/app.routes.ts (318 bytes)' },
          { t: 'cmd', text: 'ng g acme-tools:feature orders' }, { t: 'err', text: 'Feature "orders" already exists.' }] },
      { caption: 'The builder half: register a target that uses <code>acme-tools:size-check</code> and run it like any other target; it fails when the folder grows too big.',
        files: ['package.json', '~ angular.json', 'src/app/orders/orders.ts', 'src/app/app.routes.ts'],
        add: [{ t: 'cmd', text: 'ng run shop:size' }, { t: 'out', text: 'dist/shop/browser: 912 kB' },
          { t: 'err', text: 'Over budget: 912 kB > 900 kB' }, { t: 'dim', text: '(exit code 1, so CI stops here)' }] }
    ]
  },

  code: [
    { label: 'AngularJS era (Yeoman generator)', lang: 'js', src: `// generator-acme/generators/feature/index.js
const Generator = require('yeoman-generator');

module.exports = class extends Generator {
  constructor(args, opts) {
    super(args, opts);
    this.argument('name', { type: String, required: true });
  }
  writing() {
    // copies straight to disk: no dry run, no rollback if a later step fails
    this.fs.copyTpl(
      this.templatePath('feature.controller.js'),
      this.destinationPath(\`app/\${this.options.name}/\${this.options.name}.controller.js\`),
      { name: this.options.name }
    );
  }
};
// yo acme:feature orders` },
    { label: 'collection, package and schema', lang: 'json', src: `// src/collection.json
{
  "$schema": "../node_modules/@angular-devkit/schematics/collection-schema.json",
  "schematics": {
    "feature": {
      "description": "Lazy feature: component, spec and route.",
      "factory": "./feature/index#feature",
      "schema": "./feature/schema.json"
    }
  }
}

// package.json: how ng g and ng run find them
{
  "name": "acme-tools",
  "schematics": "./src/collection.json",
  "builders": "./builders.json"
}

// src/feature/schema.json: "$default" lets you type the name without --name=
{
  "$schema": "http://json-schema.org/draft-07/schema",
  "$id": "AcmeFeature",
  "type": "object",
  "properties": {
    "name": { "type": "string", "$default": { "$source": "argv", "index": 0 } },
    "path": { "type": "string", "description": "Folder for the feature." }
  },
  "required": ["name"]
}` },
    { label: 'feature/index.ts (the Rule)', lang: 'ts', src: `import { strings } from '@angular-devkit/core';
import {
  Rule, SchematicContext, SchematicsException, Tree,
  apply, applyTemplates, chain, mergeWith, move, url,
} from '@angular-devkit/schematics';

interface FeatureOptions { name: string; path?: string; }

export function feature(options: FeatureOptions): Rule {
  return (tree: Tree, context: SchematicContext) => {
    const name = strings.dasherize(options.name);
    const dir = \`\${options.path ?? 'src/app'}/\${name}\`;
    if (tree.exists(\`\${dir}/\${name}.ts\`)) {
      throw new SchematicsException(\`Feature "\${options.name}" already exists.\`);
    }
    context.logger.info(\`Adding feature \${name}\`);
    const files = apply(url('./files'), [applyTemplates({ ...strings, ...options }), move(dir)]);
    return chain([mergeWith(files), addRoute(name, strings.classify(options.name))]);
  };
}

function addRoute(path: string, className: string): Rule {
  return (tree: Tree) => {
    const file = 'src/app/app.routes.ts';
    if (!tree.exists(file)) return tree;   // no app here, e.g. a test run inside this package
    const text = tree.readText(file);
    const line = \`  { path: '\${path}', loadComponent: () => import('./\${path}/\${path}').then(m => m.\${className}) },\\n\`;
    const recorder = tree.beginUpdate(file);
    recorder.insertLeft(text.lastIndexOf('];'), line);
    tree.commitUpdate(recorder);
    return tree;
  };
}` },
    { label: 'files/__name@dasherize__.ts.template', lang: 'ts', src: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

@Component({
  selector: 'app-<%= dasherize(name) %>',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: \`<h1>{{ title() }}</h1>\`,
})
export class <%= classify(name) %> {
  protected readonly title = signal('<%= classify(name) %>');
}` },
    { label: 'A builder (createBuilder)', lang: 'ts', src: `// src/size-check/index.ts   (builders.json: "size-check": { "implementation": "./src/size-check/index.js", "description": "Folder size budget",
//                                                              "schema": "./src/size-check/schema.json" })
import { BuilderContext, BuilderOutput, createBuilder } from '@angular-devkit/architect';
import { JsonObject } from '@angular-devkit/core';
import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

interface Options extends JsonObject { dir: string; maxKb: number; }

export default createBuilder<Options>(async (options, context: BuilderContext): Promise<BuilderOutput> => {
  const dir = join(context.workspaceRoot, options.dir);
  let bytes = 0;
  for (const f of await readdir(dir)) bytes += (await stat(join(dir, f))).size;
  const kb = Math.round(bytes / 1024);
  context.logger.info(\`\${options.dir}: \${kb} kB\`);
  return kb <= options.maxKb
    ? { success: true }
    : { success: false, error: \`Over budget: \${kb} kB > \${options.maxKb} kB\` };
});

// angular.json, under projects.shop.architect:
// "size": { "builder": "acme-tools:size-check", "options": { "dir": "dist/shop/browser", "maxKb": 900 } }` }
  ],

  commands: [
    { cmd: 'schematics blank --name=acme-tools', why: 'Creates a ready-to-build schematics package (collection, one schematic, a spec, tsconfig). Starting by hand, you mostly get the <code>collection.json</code> paths wrong.' },
    { cmd: 'schematics blank --name=feature', why: 'Run inside the package: adds another schematic to the existing collection instead of creating a new package.' },
    { cmd: 'schematics .:feature --name=orders --dry-run=false', why: 'With a local path (<code>.</code>) the schematics CLI runs in debug mode, which is a dry run. Without <code>--dry-run=false</code> you wonder why no files appeared.' },
    { cmd: 'ng g acme-tools:feature orders --dry-run', why: 'Shows every CREATE and UPDATE against the real app and writes nothing. Run it after each change to the schematic before anyone uses it.' },
    { cmd: 'ng g acme-tools:feature --help', why: 'Lists the options from your <code>schema.json</code>, the same way built-in schematics document theirs, so teammates don\'t need to read your source.' },
    { cmd: 'ng run shop:size', why: 'Runs a custom builder target. Any target name works (<code>ng build</code>, <code>ng test</code> are just shortcuts for well-known ones), and a non-success result exits non-zero for CI.' }
  ],

  tips: [
    'Test schematics with <code>SchematicTestRunner</code> from <code>@angular-devkit/schematics/testing</code> (the blank spec already uses it). <b>Why:</b> it runs the rule on an in-memory tree in milliseconds. You can check the exact files and route line without generating anything in a real app.',
    'Edit existing files through <code>tree.beginUpdate()</code> or the helpers in <code>@schematics/angular/utility</code>, never with <code>fs</code>. <b>Why:</b> <code>fs</code> writes immediately, which breaks <code>--dry-run</code>, and a failure later in the rule leaves the app half-edited.',
    'Add an <code>ng-add</code> schematic to a library\'s collection. <b>Why:</b> <code>ng add your-lib</code> then installs and configures it (providers, styles, angular.json) in one step, instead of a README of manual edits each consumer gets slightly wrong.',
    'Ship <code>ng update</code> migrations for breaking changes in your own libraries (an <code>"ng-update": { "migrations": ... }</code> block in package.json). <b>Why:</b> consumers get their code rewritten on upgrade, just like with Angular\'s own packages.'
  ],

  gotcha: 'Templates are found relative to the <b>compiled</b> JavaScript, but <code>tsc</code> doesn\'t copy <code>files/</code>, <code>schema.json</code> or <code>collection.json</code> into the output folder. If the package points at a <code>dist/</code> build, add a copy step for those files. Otherwise <code>url(\'./files\')</code> finds nothing and the schematic "succeeds" with zero files created.',

  quiz: [
    { q: 'Why can ng g … --dry-run show the full result without touching the disk?', options: ['It runs the schematic in a Docker container', 'It reads the result from a cache of earlier runs', 'Schematics edit a virtual Tree; the CLI writes it out only at the end, and dry run skips that step', 'It only prints the file names from collection.json'], answer: 2, why: 'Rules transform an in-memory Tree. The CLI commits the Tree to disk only after the whole rule succeeds; --dry-run prints the changes and stops.' },
    { q: 'What makes ng run shop:size use your own builder?', options: ['A target in angular.json whose "builder" is "acme-tools:size-check", with the package\'s "builders" field pointing at builders.json', 'A file named size.builder.ts in src/app', 'Registering it in collection.json', 'Adding --builder=size to ng build'], answer: 0, why: 'angular.json names the builder as package:builder. The CLI finds the package\'s builders.json through its package.json "builders" field.' },
    { q: 'You run schematics .:feature --name=orders in the schematic\'s own folder and no files appear. Why?', options: ['The schematic needs ng g instead', 'A local collection path turns on debug mode, which defaults to a dry run', 'collection.json is invalid', 'Schematics never create files outside node_modules'], answer: 1, why: 'The schematics CLI sets debug (and so dry run) to true when the collection is a relative path. Pass --dry-run=false (or --debug=false) to write.' }
  ]
});
