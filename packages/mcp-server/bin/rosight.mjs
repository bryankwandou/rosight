#!/usr/bin/env node
import { runBridgeDaemon, runStdioServer } from '../src/index.mjs';
import { buildClientConfigSnippet, runDoctor, runInstall } from '../src/installer.mjs';
import { buildPluginRbxmx } from '../src/plugin-builder.mjs';

const [, , command = 'stdio', arg1] = process.argv;

async function main() {
  switch (command) {
    case 'stdio':
      await runStdioServer();
      break;

    case 'bridge':
      await runBridgeDaemon();
      break;

    case 'install': {
      const res = runInstall();
      process.stdout.write(JSON.stringify(res, null, 2) + '\n');
      break;
    }

    case 'build-plugin': {
      const res = buildPluginRbxmx(arg1 ? { outputPath: arg1 } : {});
      process.stdout.write(JSON.stringify(res, null, 2) + '\n');
      break;
    }

    case 'doctor': {
      const res = await runDoctor();
      process.stdout.write(JSON.stringify(res, null, 2) + '\n');
      if (!res.ok) process.exitCode = 1;
      break;
    }

    case 'config': {
      const snippet = buildClientConfigSnippet(arg1 || 'antigravity');
      process.stdout.write(
        typeof snippet === 'string' ? snippet + '\n' : JSON.stringify(snippet, null, 2) + '\n'
      );
      break;
    }

    default:
      process.stderr.write(
        'Usage: rosight <stdio | bridge | install | build-plugin [path] | doctor | config [client]>\n'
      );
      process.exit(1);
  }
}

main().catch((err) => {
  process.stderr.write(`RoSight fatal error: ${err?.stack || err}\n`);
  process.exit(1);
});
