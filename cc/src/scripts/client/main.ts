/** @noSelfInFile */
import { ClientAPI, getRuntimeConfig, hasConfig, registerConfig, unlockConfig } from './api';

export * from './api';

export interface ConnectOptions {
	terminal?: ITerminal;
	password?: string;
	serverAddress?: string;
	allowRegister?: boolean;
}

/**
 * Authenticates and returns a ready-to-use `ClientAPI` instance from `/config.json`.
 * Runs the built-in password unlock UI (or registration UI if `/config.json` does not exist)
 * unless `options.password` is provided.
 */
export function connect(options?: ConnectOptions): ClientAPI {
	const terminal = options?.terminal ?? term;
	const isInteractive = options?.password === undefined;
	const allowRegister = options?.allowRegister ?? isInteractive;

	let config;
	if (!hasConfig()) {
		if (!allowRegister) {
			throw new Error(
				'No BlockChain config found at /config.json. Run "blockchain" first to register this computer.'
			);
		}
		config = registerConfig(terminal);
		if (!config) {
			throw new Error('Registration cancelled.');
		}
	} else if (!isInteractive) {
		config = getRuntimeConfig(terminal, options!.password);
		if (!config) {
			throw new Error('Authentication failed: invalid password or corrupted /config.json.');
		}
	} else {
		config = unlockConfig(terminal);
		if (!config) {
			throw new Error('Authentication cancelled.');
		}
	}

	return new ClientAPI(
		config.clientId,
		config.masterKey,
		options?.serverAddress ?? config.serverAddress
	);
}
