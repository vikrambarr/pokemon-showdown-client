import { Dex, toID, type ID } from "./battle-dex.ts";
import { Species } from "./battle-dex-data.ts";

const CSP = `default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:`;
const SANDBOX = `<meta http-equiv="Content-Security-Policy" content="${CSP}"><script>
onmessage = async ({ data: [script, dex, isBattle], ports: [port] }) => {
	const worker = new Worker(URL.createObjectURL(new Blob([script])));
	if (!isBattle) return worker.postMessage([dex], [port]);
	const curve = { name: 'ECDH', namedCurve: 'P-256' };
	const { publicKey, privateKey } = await crypto.subtle.generateKey(curve, false, ['deriveBits']);
	const ownKey = new Uint8Array(await crypto.subtle.exportKey('raw', publicKey));
	port.postMessage([...ownKey].map(byte => byte.toString(16).padStart(2, '0')).join(''));
	onmessage = async ({ data }) => {
		const bytes = Uint8Array.from(data.match(/../g), byte => parseInt(byte, 16));
		const serverKey = await crypto.subtle.importKey('raw', bytes, curve, false, []);
		const key = await crypto.subtle.deriveBits({ name: 'ECDH', public: serverKey }, privateKey, 256);
		worker.postMessage([dex, new Uint8Array(key)], [port]);
	};
};
</script>`;

export const DexHost = new class {
	query: (target: string) => Promise<{
		id: ID, mod: ID, title: string, formats: string[],
		dexes: { mod: ID, base: string, files: object, images: string[] }[],
	}> = null!;
	show: (formatid: ID) => void = null!;
	private link = /[?&]([\w-]+\/[\w-]+)$/.exec(location.search)?.[1];
	private tables: { [mod: string]: {
		worker: Promise<{ port: MessagePort, frame: HTMLIFrameElement }>,
		loading: { [name: string]: Promise<void> | null },
		load: (name: string) => Promise<void>,
	}, } = {};
	private fusionIndex: JQuery.jqXHR | null = null;
	private battles: { [roomid: string]: Promise<{ port: MessagePort, frame: HTMLIFrameElement }> } = {};

	private start(target: string, isBattle: boolean, onMessage: (data: any) => void) {
		const { testclient, dexWorkerCachebuster } = window.Config;
		const url = `${testclient ? '' : Dex.resourcePrefix}data/dex-worker.js?${dexWorkerCachebuster}`;
		const frame = document.createElement('iframe');
		frame.setAttribute('sandbox', 'allow-scripts');
		frame.style.display = 'none';
		frame.srcdoc = SANDBOX;
		const loaded = new Promise(resolve => {
			frame.onload = resolve;
			document.body.appendChild(frame);
		});
		const { port1: port, port2 } = new MessageChannel();
		port.onmessage = ev => onMessage(ev.data);
		return Promise.all([$.ajax({ url, dataType: 'text' }), this.query(target), loaded]).then(([script, dex]) => {
			frame.contentWindow!.postMessage([script, dex, isBattle], '*', [port2]);
			for (const { base, images } of dex.dexes) {
				for (const image of images) {
					const imageid = image.slice(0, -4);
					Dex.images[imageid] = Dex.images[`${dex.mod}/${imageid}`] = `${base}/${image}`;
				}
			}
			return { port, frame };
		});
	}
	load(formatid: ID, names: string[] = []): Promise<unknown> | null {
		const { isCustomDex, mod, name } = Dex.formats.get(formatid);
		if (!isCustomDex) return null;
		const { loading, load } = this.tables[mod] ||= this.startTable(name, mod);
		const promises = ['', ...names.filter(species => species?.includes('+'))].map(species => {
			if (loading[species] === undefined) loading[species] = load(species).then(() => { loading[species] = null; });
			return loading[species]!;
		}).filter(Boolean);
		return promises.length ? Promise.all(promises) : null;
	}
	private startTable(name: string, mod: ID) {
		const replies: ((data: any) => void)[] = [];
		const worker = this.start(name, false, data => replies.shift()!(JSON.parse(data.replace(/[<>&`]|\\"/g, ''))));
		const loading: { [name: string]: Promise<void> | null } = {};
		const load = (species: string) => worker.then(({ port, frame }) => new Promise<void>(resolve => {
			replies.push(data => {
				if (!species) {
					window.BattleTeambuilderTable[mod] = data;
					if (!data.fusionFormats.length) frame.remove();
				} else if (data.species.exists) {
					const { id } = data.species;
					data.species.baseSpecies = data.species.baseSpecies.split('+')[0];
					Dex.mod(mod).cache.Species[id] = new Species(id, data.species.name, data.species);
					window.BattleTeambuilderTable[mod].learnsets[id] = data.learnset;
					this.fusionIndex ||= $.ajax({
						url: `${Dex.resourcePrefix}sprites/fusion-sprites/index.js`, dataType: 'script', cache: true,
					});
					return void this.fusionIndex.always(() => {
						this.addFusionSprite(mod, data.species);
						resolve();
					});
				}
				resolve();
			});
			port.postMessage(species);
		}));
		return { worker, loading, load };
	}
	private addFusionSprite(mod: ID, { id, name }: Species) {
		const { nums, sprites } = window.BattleFusionIndex || { nums: {}, sprites: {} };
		const [head, body] = name.split('+').map(part => (
			nums[toID(part)] || nums[toID(Dex.species.get(part).baseSpecies)]
		));
		const alt = name.split('+')[2] || '';
		const file = [body + alt, body].find(sprite => sprites[head]?.includes(sprite));
		if (file) Dex.images[`${mod}/sprites/front/${id}`] = `${Dex.resourcePrefix}sprites/fusion-sprites/${head}.${file}.png`;
	}
	reset() {
		for (const mod in this.tables) {
			void this.tables[mod].worker.then(({ frame }) => frame.remove());
			delete window.BattleTeambuilderTable[mod];
			delete Dex.moddedDexes[mod];
		}
		this.tables = {};
		const saved: string[] = JSON.parse(localStorage.getItem('showdown_dexes') || '[]');
		this.add(saved);
		if (!this.link) return;
		void this.query(this.link).then(({ title, formats }) => {
			if (title) {
				const others = saved.filter(name => !name.startsWith(title));
				localStorage.setItem('showdown_dexes', JSON.stringify([...formats, ...others]));
			}
			this.add(formats);
			this.show(toID(formats[0]));
		});
		this.link = undefined;
	}
	add(names: string[]) {
		for (const name of names.map(format => format.split('@@@')[0])) {
			const [title, section] = /^\[Gen \d (.+\/.+)\]/.exec(name) || [];
			if (!section) continue;
			const id = toID(name);
			window.BattleFormats[id] = {
				id, name, section, mod: toID(title), team: name.includes('Random') ? 'preset' : null,
				isCustomDex: true, challengeShow: true, effectType: 'Format',
			};
			Dex.formats.load(window.BattleFormats);
		}
	}
	receive(roomid: string, message: string, send: (message: string) => void) {
		const [type, value] = message.split('|');
		if (type === 'new') {
			this.stop(roomid);
			let index = -1;
			this.battles[roomid] = this.start(roomid, true, data => send(`/hostbattle ${index++},${data}`));
			return;
		}
		void this.battles[roomid]?.then(({ port, frame }) => {
			if (type === 'key') frame.contentWindow!.postMessage(value, '*');
			else port.postMessage(message);
		});
	}
	stop(roomid: string) {
		void this.battles[roomid]?.then(({ frame }) => frame.remove());
		delete this.battles[roomid];
	}
};
