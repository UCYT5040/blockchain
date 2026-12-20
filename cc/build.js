const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
	process.loadEnvFile(envPath);
}

const scriptsDir = path.join(__dirname, 'src', 'scripts');
const distDir = path.join(__dirname, 'dist');
const datapackRomDir = path.join(
	__dirname,
	'..',
	'datapacks',
	'blockchain',
	'data',
	'computercraft',
	'lua',
	'rom'
);

const romTargets = {
	client: path.join(datapackRomDir, 'modules', 'main', 'client.lua'),
	crypto: path.join(datapackRomDir, 'modules', 'main', 'crypto.lua'),
	protocol: path.join(datapackRomDir, 'modules', 'main', 'protocol.lua'),
	blockchain: path.join(datapackRomDir, 'programs', 'blockchain.lua')
};

if (!fs.existsSync(distDir)) {
	fs.mkdirSync(distDir, { recursive: true });
}

// Function to auto-generate tsconfig.json if missing
function ensureTsConfig(scriptName, scriptDirPath) {
	const tsConfigPath = path.join(scriptDirPath, 'tsconfig.json');
	if (!fs.existsSync(tsConfigPath)) {
		const tsConfig = {
			extends: '../../../tsconfig.base.json',
			compilerOptions: {
				rootDir: '../../../..'
			},
			tstl: {
				luaBundle: `../../../dist/${scriptName}.lua`,
				luaBundleEntry: './main.ts'
			},
			include: ['./**/*', '../../shared/**/*', '../../../../common/**/*']
		};
		fs.writeFileSync(tsConfigPath, JSON.stringify(tsConfig, null, 2));
		console.log(`[Auto-Config] Generated tsconfig.json for script "${scriptName}"`);
	}
	return tsConfigPath;
}

// Target specific script or build all scripts
const targetScript = process.argv[2];

if (!fs.existsSync(scriptsDir)) {
	console.error('No src/scripts directory found.');
	process.exit(1);
}

const entries = fs.readdirSync(scriptsDir, { withFileTypes: true });
const scriptFolders = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);

const toBuild = targetScript ? [targetScript] : scriptFolders;

if (toBuild.length === 0) {
	console.log('No scripts found to build.');
	process.exit(0);
}

console.log(`Building CC scripts: ${toBuild.join(', ')}...`);

for (const scriptName of toBuild) {
	const scriptDirPath = path.join(scriptsDir, scriptName);
	if (!fs.existsSync(scriptDirPath)) {
		console.error(`Script directory "${scriptName}" does not exist in src/scripts/`);
		continue;
	}

	const tsConfigPath = ensureTsConfig(scriptName, scriptDirPath);

	console.log(`Building ${scriptName}...`);
	try {
		let tstlScript;
		try {
			tstlScript = require.resolve('@jackmacwindows/typescript-to-lua/dist/tstl.js', {
				paths: [__dirname]
			});
		} catch {
			try {
				tstlScript = require.resolve('typescript-to-lua/dist/tstl.js', { paths: [__dirname] });
			} catch {
				tstlScript = null;
			}
		}

		if (tstlScript) {
			execSync(`"${process.execPath}" "${tstlScript}" -p "tsconfig.json"`, {
				stdio: 'inherit',
				cwd: scriptDirPath
			});
		} else {
			const tstlBin = path.join(
				__dirname,
				'node_modules',
				'.bin',
				process.platform === 'win32' ? 'tstl.cmd' : 'tstl'
			);
			const cmd = fs.existsSync(tstlBin)
				? `"${tstlBin}" -p "tsconfig.json"`
				: `npx tstl -p "tsconfig.json"`;
			execSync(cmd, { stdio: 'inherit', cwd: scriptDirPath, shell: true });
		}
		const outFile = path.join(distDir, `${scriptName}.lua`);
		const lua = fs.readFileSync(outFile, 'utf8');
		if (lua.includes('__SERVER_TOKEN__')) {
			const token = process.env.SERVER_TOKEN;
			if (!token) {
				throw new Error(`SERVER_TOKEN env var is required to build "${scriptName}"`);
			}
			const escaped = token
				.replace(/\\/g, '\\\\')
				.replace(/"/g, '\\"')
				.replace(/'/g, "\\'")
				.replace(/\r/g, '\\r')
				.replace(/\n/g, '\\n');
			fs.writeFileSync(outFile, lua.replaceAll('__SERVER_TOKEN__', escaped));
		}

		console.log(`✓ Built dist/${scriptName}.lua`);
		const romDest = romTargets[scriptName];
		if (romDest) {
			fs.mkdirSync(path.dirname(romDest), { recursive: true });
			fs.copyFileSync(outFile, romDest);
			console.log(`✓ Synced ${path.relative(path.join(__dirname, '..'), romDest)}`);
		}
	} catch (err) {
		console.error(`✕ Failed to build ${scriptName}: ${err instanceof Error ? err.message : err}`);
		process.exitCode = 1;
	}
}
