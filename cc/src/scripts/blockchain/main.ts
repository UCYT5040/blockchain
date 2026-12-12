import { write, writeLine } from '@shared/term';
import { displayMOTD } from '@shared/motd';
import { type BlitData } from '@common/prettyText';
import { connect, type ClientAPI } from 'client';
import { initChatListener, openChatMenu } from './chat';

function runApp(): void {
	let client: ClientAPI;
	try {
		client = connect();
	} catch (err) {
		writeLine(term, err instanceof Error ? err.message : String(err));
		return;
	}

	initChatListener(client);

	let motd: BlitData[] | null = null;
	let motdLoaded = false;

	function fetchMOTD(): void {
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
	}

	function menu(): void {
		while (true) {
			term.clear();
			term.setCursorPos(1, 1);
			if (motd) displayMOTD(term, motd);

			writeLine(term, '[1] Chats');
			writeLine(term, '[2] Exit');
			write(term, 'Select option: ');

			const selection = read();

			if (selection === '1') {
				openChatMenu(client);
			} else if (selection === '2') {
				term.clear();
				term.setCursorPos(1, 1);
				return;
			}
		}
	}

	function mainUI(): void {
		fetchMOTD();

		while (!motdLoaded) {
			os.sleep(0.05);
		}

		menu();
	}

	parallel.waitForAny(() => client.listen(), mainUI);
}

runApp();
