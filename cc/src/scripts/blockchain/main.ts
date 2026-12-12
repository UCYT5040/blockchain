import { write, writeLine } from '@shared/term';
import { displayMOTD } from '@shared/motd';
import { type BlitData } from '@common/prettyText';
import { connect, type ClientAPI } from 'client';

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
				error: err instanceof Error ? err.message : String(err)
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
		writeLine(term, err instanceof Error ? err.message : String(err));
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

runApp();
