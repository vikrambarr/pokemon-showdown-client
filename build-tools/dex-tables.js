'use strict';

const OVERRIDES = [
	['Pokedex', 'species', 'overrideSpeciesData', [
		'abilities', 'baseStats', 'cosmeticFormes', 'isNonstandard', 'requiredItems', 'types', 'unreleasedHidden',
	]],
	['Moves', 'moves', 'overrideMoveData', [
		'accuracy', 'basePower', 'category', 'flags', 'isNonstandard', 'pp', 'priority', 'target', 'type',
	]],
	['Abilities', 'abilities', 'overrideAbilityData', ['flags', 'isNonstandard', 'rating']],
	['Items', 'items', 'overrideItemData', ['fling', 'isNonstandard', 'naturalGift']],
];

const TIER_ORDER = [
	"CAP", "CAP NFE", "CAP LC", "AG", "(AG)", "Uber", "OU", "(OU)", "UUBL", "UU", "RUBL", "RU", "NUBL", "NU", "PUBL", "PU", "ZUBL", "ZU", "New", "NFE", "LC", "Unreleased",
];

const gen3HMs = new Set(['cut', 'fly', 'surf', 'strength', 'flash', 'rocksmash', 'waterfall', 'dive']);
const gen4HMs = new Set(['cut', 'fly', 'surf', 'strength', 'rocksmash', 'waterfall', 'rockclimb']);

function buildOverrides(dex, parentDex, addNew = false) {
	const tables = {};
	for (const [dataType, effectType, tableName, overrideKeys] of OVERRIDES) {
		const table = tables[tableName] = {};
		for (const id in dex.data[dataType]) {
			const entry = dex[effectType].get(id);
			if (entry.isCosmeticForme && dex.gen !== parentDex.gen) continue;
			const parentEntry = parentDex[effectType].get(id);
			const newKeys = parentEntry.exists ? [...overrideKeys, 'desc', 'shortDesc'] : Object.keys(entry);
			for (const key of addNew ? newKeys : overrideKeys) {
				if (key === 'category' && dex.gen <= 3) continue;
				if (JSON.stringify(entry[key]) !== JSON.stringify(parentEntry[key])) {
					if (!table[id]) table[id] = {};
					table[id][key] = entry[key];
				}
			}
		}
	}
	return tables;
}

function buildLearnsets(dex, eggMoves = true, ids = Object.keys(dex.data.Learnsets)) {
	const learnsets = {};
	for (const id of ids) {
		const learnset = dex.species.getLearnsetData(id).learnset;
		if (!learnset) continue;
		learnsets[id] = {};
		for (const moveid in learnset) {
			const gens = learnset[moveid].map(x => Number(x[0]));
			const minGen = Math.min(...gens);
			let legalGens = '';

			if (minGen <= 4 && (gen3HMs.has(moveid) || gen4HMs.has(moveid))) {
				let available = false;

				if (minGen === 3) {
					legalGens += '3';
					available = true;
				}
				if (available) available = !gen3HMs.has(moveid);

				if (available || gens.includes(4)) {
					legalGens += '4';
					available = true;
				}
				if (available) available = !gen4HMs.has(moveid);

				const minUpperGen = available ? 5 : Math.min(
					...gens.filter(gen => gen > 4)
				);
				legalGens += '0123456789'.slice(minUpperGen, dex.gen + 1);
			} else {
				legalGens = '0123456789'.slice(minGen, dex.gen + 1);
			}

			if (gens.includes(6)) legalGens += 'p';
			for (const [gen, code] of [[7, 'q'], [8, 'g'], [9, 'a']]) {
				if (gen <= dex.gen && learnset[moveid].some(x => x.startsWith(gen) && x !== `${gen}V`)) legalGens += code;
			}
			if (eggMoves && learnset[moveid].includes('9E')) legalGens += 'e';
			learnsets[id][moveid] = legalGens;
		}
	}
	return learnsets;
}

module.exports = { TIER_ORDER, buildOverrides, buildLearnsets };
