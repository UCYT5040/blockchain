/** @noSelfInFile */
import * as crypto from 'crypto';
import { SERVER_ADDRESS } from '@shared/const';
import { write, writeLine } from '@shared/term';

export const REGISTRATION_SITE = 'https://blockchain.hackclub.com/computers';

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

/**
 * Guides the user through registering this computer and saving an encrypted `/config.json`.
 * Returns `null` if the user cancels with a blank Client ID or Master Key.
 */
export function registerConfig(terminal?: ITerminal): RuntimeClientConfig | null {
	const target = terminal ?? term;

	target.clear();
	target.setCursorPos(1, 1);
	write(
		target,
		`Config not found. You should register this computer.
It is generally recommended that you register each of your computers separately.
Visit ${REGISTRATION_SITE} to retrieve registration details.
(Enter a blank response to quit)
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
