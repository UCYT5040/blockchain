/** @noSelfInFile */
import * as crypto from 'crypto';
import { SERVER_ADDRESS, SERVER_URL } from '@shared/const';
import { write, writeLine } from '@shared/term';
import type {
	PairingPollRequest,
	PairingPollResponse,
	PairingStartRequest,
	PairingStartResponse
} from '@common/pairing';

export const REGISTRATION_SITE = 'https://blockchain.hackclub.com/computers';
const POLL_INTERVAL_SECONDS = 2;

export interface StoredClientConfig {
	clientId: string;
	masterKeyEncrypted: string;
	serverAddress: string;
	salt: string;
	iv: string;
	mac: string;
}

export interface RuntimeClientConfig extends Omit<
	StoredClientConfig,
	'masterKeyEncrypted' | 'salt' | 'iv' | 'mac'
> {
	masterKey: string;
	masterKeyEncrypted?: string;
	salt?: string;
	iv?: string;
	mac?: string;
}

export function hasConfig(): boolean {
	return fs.exists('/config.json');
}

export function loadConfig(): StoredClientConfig | null {
	if (!fs.exists('/config.json')) return null;

	const [file, reason] = fs.open('/config.json', 'r');
	if (!file) {
		error('Failed to open config file: ' + reason);
	}

	const data = file.readAll();
	file.close();

	return textutils.unserialiseJSON(data) as StoredClientConfig;
}

export function saveConfig(config: StoredClientConfig): void {
	const [file, reason] = fs.open('/config.json', 'w');

	if (!file) {
		error('Failed to open config file: ' + reason);
	}

	file.write(textutils.serialiseJSON(config));
	file.close();
}

function authenticate(terminal?: ITerminal, mode: 'unlock' | 'create' = 'unlock'): string {
	const target = terminal ?? term;

	target.clear();
	target.setCursorPos(1, 1);

	if (mode === 'create') {
		write(
			target,
			`Create Local Password
Choose a password to encrypt your stored key on this computer.
Password: `
		);
	} else {
		write(
			target,
			`Authentication
A password is necessary to read your stored key.
Warning: Only enter your password if you trust this program.
(Enter a blank password to cancel)
Password: `
		);
	}

	return read('*');
}

export function getRuntimeConfig(
	terminal?: ITerminal,
	password?: string
): RuntimeClientConfig | null {
	const storedConfig = loadConfig();

	if (!storedConfig) {
		return null;
	}

	const resolvedPassword = password !== undefined ? password : authenticate(terminal, 'unlock');
	if (password === undefined && resolvedPassword === '') {
		return null;
	}

	const kek = crypto.deriveKey(resolvedPassword, storedConfig.salt);

	const expectedMac = crypto.blake2s(kek + storedConfig.iv + storedConfig.masterKeyEncrypted);
	if (!crypto.constantTimeCompare(expectedMac, storedConfig.mac)) {
		return null;
	}

	return {
		...storedConfig,
		masterKey: crypto.decryptText(storedConfig.masterKeyEncrypted, kek, storedConfig.iv)
	} as RuntimeClientConfig;
}

export function saveRuntimeConfig(
	config: RuntimeClientConfig,
	terminal?: ITerminal,
	password?: string
): void {
	const salt = crypto.generateRandomHex(16);
	const iv = crypto.generateRandomHex(8);

	const resolvedPassword = password !== undefined ? password : authenticate(terminal, 'create');

	const kek = crypto.deriveKey(resolvedPassword, salt);

	const ciphertext = crypto.encryptText(config.masterKey, kek, iv);

	const mac = crypto.blake2s(kek + iv + ciphertext);

	const storedConfig: StoredClientConfig = {
		clientId: config.clientId,
		masterKeyEncrypted: ciphertext,
		serverAddress: config.serverAddress,
		salt,
		iv,
		mac
	};

	saveConfig(storedConfig);
}

/**
 * Prompts the user to unlock `/config.json`, retrying on an incorrect password.
 * Returns `null` if `/config.json` does not exist or the user cancels with a blank password.
 */
export function unlockConfig(terminal?: ITerminal): RuntimeClientConfig | null {
	if (!hasConfig()) {
		return null;
	}

	const target = terminal ?? term;

	while (true) {
		const password = authenticate(target, 'unlock');
		if (password === '') {
			return null;
		}

		const config = getRuntimeConfig(target, password);
		if (config) {
			return config;
		}

		writeLine(target, 'Incorrect password. Please try again.');
		os.sleep(1.5);
	}
}

function postJson<T>(path: string, payload: unknown): T | null {
	const headers = new LuaMap<string, string>();
	headers['Content-Type'] = 'application/json';

	const [res] = http.post(
		`${SERVER_URL}/${path}`,
		textutils.serialiseJSON(payload),
		headers
	);
	if (!res) {
		return null;
	}

	const raw = res.readAll() as string;
	res.close();

	try {
		return textutils.unserialiseJSON(raw) as T;
	} catch {
		return null;
	}
}

function registerManual(target: ITerminal): RuntimeClientConfig | null {
	target.clear();
	target.setCursorPos(1, 1);
	write(
		target,
		`Manual Computer Registration
It is generally recommended that you register each of your computers separately.
Visit ${REGISTRATION_SITE} to retrieve registration details.
(Enter a blank response to go back)
Enter your Client ID: `
	);

	const clientId = read().trim();
	if (clientId === '') {
		return null;
	}

	write(target, 'Enter your Master Key: ');
	const masterKey = read('*').trim();
	if (masterKey === '') {
		return null;
	}

	const config: RuntimeClientConfig = {
		clientId,
		masterKey,
		serverAddress: SERVER_ADDRESS
	};

	saveRuntimeConfig(config, target);
	writeLine(target, 'Saved to `/config.json`.');

	return config;
}

function registerWithCode(target: ITerminal): RuntimeClientConfig | null {
	if (!http) {
		writeLine(target, 'HTTP API is disabled on this computer. Use manual entry instead.');
		os.sleep(2);
		return null;
	}

	target.clear();
	target.setCursorPos(1, 1);
	writeLine(target, 'Requesting pairing code...');

	const startPayload: PairingStartRequest = {
		computerId: os.computerID(),
		label: os.getComputerLabel() ?? null
	};
	const startRes = postJson<PairingStartResponse>('pairing/start', startPayload);
	if (!startRes || !startRes.code || !startRes.claimToken) {
		writeLine(target, 'Failed to contact pairing server. Try manual entry or try again.');
		os.sleep(2);
		return null;
	}

	target.clear();
	target.setCursorPos(1, 1);
	writeLine(target, 'Pair this computer');
	writeLine(target, `1. Visit ${REGISTRATION_SITE}`);
	writeLine(target, `2. Enter pairing code: ${startRes.code}`);
	writeLine(target, '');
	writeLine(target, 'Waiting for approval... (press Q to cancel)');

	const deadline = os.clock() + (startRes.expiresInSeconds || 300);
	let timerId = os.startTimer(POLL_INTERVAL_SECONDS);

	while (true) {
		const eventData = os.pullEvent();
		const eventName = eventData[0] as string;

		if (eventName === 'char') {
			const ch = eventData[1] as string;
			if (ch.toLowerCase() === 'q') {
				writeLine(target, 'Pairing cancelled.');
				os.sleep(1);
				return null;
			}
		} else if (eventName === 'timer') {
			const firedId = eventData[1] as number;
			if (firedId !== timerId) {
				continue;
			}

			if (os.clock() >= deadline) {
				writeLine(target, 'Pairing code expired. Please try again.');
				os.sleep(2);
				return null;
			}

			const pollPayload: PairingPollRequest = { claimToken: startRes.claimToken };
			const pollRes = postJson<PairingPollResponse>('pairing/poll', pollPayload);

			if (
				pollRes &&
				pollRes.status === 'approved' &&
				'clientId' in pollRes &&
				'masterKey' in pollRes
			) {
				const config: RuntimeClientConfig = {
					clientId: pollRes.clientId,
					masterKey: pollRes.masterKey,
					serverAddress: SERVER_ADDRESS
				};

				writeLine(target, 'Paired! Choose a local password to save your key.');
				os.sleep(1);

				saveRuntimeConfig(config, target);
				writeLine(target, 'Saved to `/config.json`.');

				return config;
			}

			if (pollRes && pollRes.status === 'expired') {
				writeLine(target, 'Pairing code expired. Please try again.');
				os.sleep(2);
				return null;
			}

			timerId = os.startTimer(POLL_INTERVAL_SECONDS);
		}
	}
}

/**
 * Guides the user through registering this computer (4-digit pairing code or manual entry)
 * and saving an encrypted `/config.json`. Returns `null` if the user quits.
 */
export function registerConfig(terminal?: ITerminal): RuntimeClientConfig | null {
	const target = terminal ?? term;

	while (true) {
		target.clear();
		target.setCursorPos(1, 1);
		writeLine(target, 'This computer is not registered yet.');
		writeLine(target, '');
		writeLine(target, '[1] Pair with a 4-digit code');
		writeLine(target, '[2] Enter Client ID & Master Key manually');
		writeLine(target, '[3] Quit');
		write(target, 'Select option: ');

		const choice = read().trim();

		if (choice === '1') {
			const config = registerWithCode(target);
			if (config) return config;
		} else if (choice === '2') {
			const config = registerManual(target);
			if (config) return config;
		} else if (choice === '3' || choice === '') {
			return null;
		}
	}
}
