import { getErrorMessage } from '@shared/error';
import { write, writeLine } from '@shared/term';
import { displayMOTD } from '@shared/motd';
import { type BlitData } from '@common/prettyText';
import { connect, type ClientAPI } from 'client';

declare const $vararg: string[] & { __tstlExtension: 'VarargConstant' };
const rawArgs = [...$vararg];
const cliArgs =
	rawArgs.length === 1 && rawArgs[0] === 'cc.src.scripts.blockchain.main' ? [] : rawArgs;

const STRING_PARAM_KEYS = new Set([
	'toClientId',
	'fromClientId',
	'transactionId',
	'clientId',
	'note'
]);

type PromiseOutcome<T> = { ok: true; value: T } | { ok: false; error: string };

function waitForPromise<T>(promise: Promise<T>, timeoutSeconds = 10): PromiseOutcome<T> {
	let done = false;
	let outcome: PromiseOutcome<T> = { ok: false, error: 'Request timed out' };

	promise
		.then((value) => {
			outcome = { ok: true, value };
			done = true;
		})
		.catch((err) => {
			outcome = {
				ok: false,
				error: getErrorMessage(err)
			};
			done = true;
		});

	const deadline = os.clock() + timeoutSeconds;
	while (!done && os.clock() < deadline) {
		os.sleep(0.05);
	}

	return outcome;
}

function runApp(): void {
	let client: ClientAPI;
	try {
		client = connect();
	} catch (err) {
		writeLine(term, getErrorMessage(err));
		return;
	}

	const computerId = os.computerID();

	let motd: BlitData[] | null = null;
	let motdLoaded = false;

	let autostartIds: number[] | null = null;
	let maxAutostart = 25;
	let autostartLoaded = false;

	function refreshInitialData(): void {
		client
			.request('motd:get')
			.then((res) => {
				const data = res as { motd?: BlitData[] };
				motd = data.motd || null;
				motdLoaded = true;
			})
			.catch(() => {
				motdLoaded = true;
			});

		client
			.listAutostart()
			.then((res) => {
				autostartIds = res.computerIds ?? [];
				maxAutostart = res.maxComputers ?? 25;
				autostartLoaded = true;
			})
			.catch(() => {
				autostartLoaded = true;
			});

		const deadline = os.clock() + 10;
		while ((!motdLoaded || !autostartLoaded) && os.clock() < deadline) {
			os.sleep(0.05);
		}
	}

	function isCurrentComputerRegistered(): boolean {
		return autostartIds !== null && autostartIds.includes(computerId);
	}

	function toggleAutostart(): void {
		const currentlyRegistered = isCurrentComputerRegistered();
		writeLine(
			term,
			currentlyRegistered
				? `Unregistering computer #${computerId} from autostart...`
				: `Registering computer #${computerId} for autostart...`
		);

		const result = waitForPromise(
			currentlyRegistered
				? client.unregisterAutostart(computerId)
				: client.registerAutostart(computerId)
		);

		if (result.ok && result.value.success) {
			autostartIds = result.value.computerIds;
			maxAutostart = result.value.maxComputers;
			writeLine(
				term,
				currentlyRegistered
					? `Unregistered computer #${computerId} from autostart.`
					: `Registered computer #${computerId} for autostart.`
			);
		} else {
			const errorMsg =
				'error' in result
					? result.error
					: 'error' in result.value
						? result.value.error
						: 'Request failed';
			writeLine(term, `Error: ${errorMsg}`);
		}

		os.sleep(1.5);
	}

	function menu(): void {
		while (true) {
			term.clear();
			term.setCursorPos(1, 1);
			if (motd) displayMOTD(term, motd);

			writeLine(term, `Computer ID: #${computerId}`);
			if (autostartIds !== null) {
				const registered = isCurrentComputerRegistered();
				writeLine(
					term,
					`Autostart: ${registered ? 'Registered' : 'Not registered'} (${autostartIds.length}/${maxAutostart})`
				);
			} else {
				writeLine(term, 'Autostart: Unavailable (could not reach server)');
			}
			writeLine(term, '');

			const registered = isCurrentComputerRegistered();
			writeLine(
				term,
				registered
					? '[1] Unregister this computer from autostart'
					: '[1] Register this computer for autostart'
			);
			writeLine(term, '[2] Exit');
			write(term, 'Select option: ');

			const selection = read();

			if (selection === '1') {
				toggleAutostart();
			} else if (selection === '2') {
				term.clear();
				term.setCursorPos(1, 1);
				return;
			}
		}
	}

	function mainUI(): void {
		refreshInitialData();
		menu();
	}

	parallel.waitForAny(() => client.listen(), mainUI);
}

function printUsage(): void {
	writeLine(term, 'Usage:');
	writeLine(term, '  blockchain                    Open registration & autostart UI');
	writeLine(term, '  blockchain curl [opts] <action> [key=val ...]');
	writeLine(term, '  blockchain help               Show this help');
}

function printCurlUsage(): void {
	writeLine(term, 'Usage: blockchain curl [options] <action> [key=val ...]');
	writeLine(term, 'Options:');
	writeLine(term, '  -p, --p2p <peerId>    Send P2P RPC to peerId instead of SERVER');
	writeLine(term, '  -d, --data <json>     JSON object payload for params');
	writeLine(term, '  -w, --password <pw>   Unlock password (skips prompt)');
	writeLine(term, '  -t, --timeout <sec>   Response timeout in seconds (default: 10)');
	writeLine(term, '  -j, --json            Print compact JSON output');
	writeLine(term, '  -h, --help            Show this help');
	writeLine(term, 'Params:');
	writeLine(term, '  key=val               String/number/boolean param');
	writeLine(term, '  key:=jsonVal          JSON-parsed param');
	writeLine(term, '  {...}                 Inline JSON object merged into params');
}

function parseJsonObject(raw: string): Record<string, unknown> | null {
	const parsed: unknown = textutils.unserialiseJSON(raw);
	if (typeof parsed !== 'object' || parsed === null) {
		return null;
	}
	return parsed as Record<string, unknown>;
}

function mergeParams(target: Record<string, unknown>, source: Record<string, unknown>): void {
	for (const key in source) {
		target[key] = source[key];
	}
}

function parsePlainValue(key: string, val: string): unknown {
	if (STRING_PARAM_KEYS.has(key)) {
		return val;
	}
	if (val === 'true') {
		return true;
	}
	if (val === 'false') {
		return false;
	}
	if (val !== '') {
		const num = tonumber(val);
		if (num !== undefined) {
			return num;
		}
	}
	return val;
}

interface ParsedCurlArgs {
	help?: boolean;
	peerId?: string;
	password?: string;
	timeoutSeconds: number;
	asJson: boolean;
	action?: string;
	params: Record<string, unknown>;
}

function parseCurlArgs(args: string[]): ParsedCurlArgs | null {
	const parsed: ParsedCurlArgs = {
		timeoutSeconds: 10,
		asJson: false,
		params: {}
	};

	let i = 0;
	while (i < args.length) {
		const arg = args[i];

		if (arg === '-h' || arg === '--help') {
			parsed.help = true;
			return parsed;
		} else if (arg === '-j' || arg === '--json') {
			parsed.asJson = true;
		} else if (arg === '-p' || arg === '--p2p') {
			const val = args[i + 1];
			if (val === undefined) {
				printError(`Missing value for ${arg}`);
				return null;
			}
			parsed.peerId = val;
			i++;
		} else if (arg === '-d' || arg === '--data') {
			const val = args[i + 1];
			if (val === undefined) {
				printError(`Missing value for ${arg}`);
				return null;
			}
			const obj = parseJsonObject(val);
			if (!obj) {
				printError(`Invalid JSON object for ${arg}`);
				return null;
			}
			mergeParams(parsed.params, obj);
			i++;
		} else if (arg === '-w' || arg === '--password') {
			const val = args[i + 1];
			if (val === undefined) {
				printError(`Missing value for ${arg}`);
				return null;
			}
			parsed.password = val;
			i++;
		} else if (arg === '-t' || arg === '--timeout') {
			const val = args[i + 1];
			if (val === undefined) {
				printError(`Missing value for ${arg}`);
				return null;
			}
			const num = tonumber(val);
			if (num === undefined || num <= 0 || !Number.isFinite(num)) {
				printError(`Invalid timeout value: ${val}`);
				return null;
			}
			parsed.timeoutSeconds = num;
			i++;
		} else if (arg.startsWith('-')) {
			printError(`Unknown option: ${arg}`);
			return null;
		} else if (parsed.action === undefined) {
			parsed.action = arg;
		} else if (arg.startsWith('{')) {
			const obj = parseJsonObject(arg);
			if (!obj) {
				printError(`Invalid JSON object param: ${arg}`);
				return null;
			}
			mergeParams(parsed.params, obj);
		} else {
			const jsonSepIndex = arg.indexOf(':=');
			const plainSepIndex = arg.indexOf('=');
			if (jsonSepIndex > 0 && (plainSepIndex === -1 || jsonSepIndex < plainSepIndex)) {
				const key = arg.substring(0, jsonSepIndex);
				const jsonVal = arg.substring(jsonSepIndex + 2);
				const value: unknown = textutils.unserialiseJSON(jsonVal);
				if (value === undefined && jsonVal !== 'null') {
					printError(`Invalid JSON value for param "${key}": ${jsonVal}`);
					return null;
				}
				parsed.params[key] = value;
			} else if (plainSepIndex > 0) {
				const key = arg.substring(0, plainSepIndex);
				const val = arg.substring(plainSepIndex + 1);
				parsed.params[key] = parsePlainValue(key, val);
			} else {
				printError(`Unexpected argument: ${arg}`);
				return null;
			}
		}

		i++;
	}

	return parsed;
}

function runCurl(args: string[]): void {
	const parsed = parseCurlArgs(args);
	if (!parsed) {
		printCurlUsage();
		return;
	}
	if (parsed.help) {
		printCurlUsage();
		return;
	}
	if (!parsed.action) {
		printError('Missing action.');
		printCurlUsage();
		return;
	}

	let client: ClientAPI;
	try {
		client = connect(
			parsed.password !== undefined
				? { password: parsed.password, allowRegister: false }
				: undefined
		);
	} catch (err) {
		printError(getErrorMessage(err));
		return;
	}

	const action = parsed.action;
	const peerId = parsed.peerId;
	const params = parsed.params;
	const timeoutSeconds = parsed.timeoutSeconds;

	let outcome: PromiseOutcome<unknown> = { ok: false, error: 'Request timed out' };
	parallel.waitForAny(
		() => client.listen(),
		() => {
			const promise = peerId
				? client.requestP2P(peerId, action, params)
				: client.request(action, params);
			outcome = waitForPromise(promise, timeoutSeconds);
		}
	);

	const finalOutcome = outcome as PromiseOutcome<unknown>;
	if ('error' in finalOutcome) {
		printError(`Error: ${finalOutcome.error}`);
		return;
	}

	const output = parsed.asJson
		? textutils.serialiseJSON(finalOutcome.value)
		: typeof finalOutcome.value === 'string'
			? finalOutcome.value
			: textutils.serialise(finalOutcome.value);
	textutils.pagedPrint(output);
}

if (cliArgs.length === 0) {
	runApp();
} else if (cliArgs[0] === 'curl') {
	runCurl(cliArgs.slice(1));
} else if (cliArgs[0] === 'help' || cliArgs[0] === '--help' || cliArgs[0] === '-h') {
	printUsage();
} else {
	printError(`Unknown command: ${cliArgs[0]}`);
	printUsage();
}
