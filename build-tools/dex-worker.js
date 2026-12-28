'use strict';
const { simFiles } = globalThis;

const resolve = (...parts) => new URL(parts.join('/').replace(/\/+/g, '/'), 'file:///').pathname.slice(1);
const builtins = {
	path: { resolve },
	fs: {
		readdirSync: () => Object.keys(simFiles).filter(file => file.endsWith('/scripts')).map(file => file.split('/')[2]),
	},
	'node:util': { isDeepStrictEqual: (a, b) => JSON.stringify(a) === JSON.stringify(b) },
};
const modules = {};
function load(from, request) {
	if (request in builtins) return builtins[request];
	const path = request.startsWith('.') ? resolve(from, '..', request) : resolve(request);
	if (!(path in simFiles)) throw Object.assign(new Error(`Cannot find module ${request}`), { code: 'MODULE_NOT_FOUND' });
	if (!modules[path]) {
		const module = modules[path] = { exports: {} };
		new Function('module', 'exports', 'require', '__dirname', simFiles[path])(
			module, module.exports, id => load(path, id), resolve(path, '..')
		);
	}
	return modules[path].exports;
}

function buildTable(dex) {
	const species = dex.species.all();
	const byTier = Object.groupBy(species.filter(s => !s.isNonstandard && s.tier !== 'Illegal'), ({ tier }) => tier);
	const { TIER_ORDER, buildOverrides, buildLearnsets } = load('', './dex-tables');
	const { formats } = dex.mod('base');
	const getFormats = ruleid => formats.all().filter(format => (
		format.customDex && formats.getRuleTable(format).has(ruleid)
	)).map(format => format.id);
	return {
		...buildOverrides(dex, dex.mod(`gen${dex.gen}`), true),
		learnsets: buildLearnsets(dex),
		overrideTier: Object.fromEntries(species.map(({ id, tier }) => [id, tier])),
		tiers: Object.keys(byTier).sort((a, b) => TIER_ORDER.indexOf(a) - TIER_ORDER.indexOf(b))
			.flatMap(tier => [['header', tier], ...byTier[tier].map(({ id }) => id)]),
		formatSlices: {},
		fusionFormats: getFormats('fusionsmod'),
		doubleAbilityFormats: getFormats('doubleabilitymod'),
		items: [['header', 'Items'], ...dex.items.all().filter(item => !item.isNonstandard).map(item => item.id)],
	};
}

function buildSpecies(dex, name) {
	const species = dex.species.get(name);
	return { species, learnset: load('', './dex-tables').buildLearnsets(dex, true, [species.id])[species.id] };
}

globalThis.onmessage = ({ data: [{ mod, title, dexes }, key], ports: [port] }) => {
	for (const dex of dexes) {
		for (const name in dex.files) simFiles[`data/mods/${dex.mod}/${name}`] = dex.files[name];
	}
	simFiles['config/formats'] += `module.exports = { Formats: [
		...module.exports.Formats.filter(format => !format.mod || /^gen[1-9]$/.test(format.mod)),
		...require('../data/mods/${mod}/formats').Formats.filter(format => format.name).map(format => ({
			...format, name: format.name.replace(/.*?]/, '${title}' || '$&'), mod: '${mod}', customDex: '${mod}',
		})),
	] };`;
	const { Dex } = load('', './sim/dex');
	const { Teams } = load('', './sim/teams');
	const { TeamValidator } = load('', './sim/team-validator');
	const { BattleStream } = load('', './sim/battle-stream');
	const { encrypt, decrypt } = load('', './lib/cipher');

	const stream = new BattleStream();
	let sent = 0;
	let received = 0;
	const send = chunk => port.postMessage(encrypt(key, 1, sent++, chunk));
	const stop = message => {
		send(`update\n|-message|${message}\n|tie`);
		send('end\n{}');
	};
	(async () => {
		for await (const chunk of stream) send(chunk);
	})().catch(stop);

	port.onmessage = ({ data }) => {
		if (!key) return port.postMessage(JSON.stringify(data ? buildSpecies(Dex.mod(mod), data) : buildTable(Dex.mod(mod))));
		let line = decrypt(key, 0, received++, data);
		if (line.startsWith('>player ')) {
			const options = JSON.parse(line.slice(11));
			if (options.team) {
				const team = Teams.unpack(options.team);
				const problems = TeamValidator.get(stream.battle.format).validateTeam(team);
				if (problems) return stop(`${options.name}: ${problems.join(' ')}`);
				line = line.slice(0, 11) + JSON.stringify({ ...options, team: Teams.pack(team) });
			}
		}
		void stream.write(line);
		if (line.startsWith('>p1 ') && stream.battle.p1.choice.error) void stream.write('>p1 default');
	};
};
