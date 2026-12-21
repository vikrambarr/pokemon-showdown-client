(function () {

	function whenLoaded(globals, callback) {
		var check = function () {
			for (var i = 0; i < globals.length; i++) {
				if (!window[globals[i]]) return false;
			}
			document.removeEventListener('load', check, true);
			callback(window.jQuery);
			return true;
		};
		if (!check()) document.addEventListener('load', check, true);
	}

	whenLoaded(['jQuery', 'Dex', 'Battle', 'Pokemon', 'BattleLog'], function ($) {

		var GLOBALS = {
			Pokedex: ['BattlePokedex', 'pokemon'],
			Moves: ['BattleMovedex', 'move'],
			Items: ['BattleItems', 'item'],
			Abilities: ['BattleAbilities', 'ability']
		};

		var TYPE_CODES = { 1: 0, 2: 1, 0.5: 2, 0: 3 };
		var STATUSES = { frb: 'Frostbitten', ptr: 'Petrified' };
		var FIELDS = {
			chessboard: '040404', mountain: '675B4F', darkcrystalcavern: '332E36', crystalcavern: '706280', snowymountain: 'F8F8F8', skyfield: 'CF6D08',
			volcanictop: '370006', cave: '906E50', electricterrainfield: 'D1BF55', grassyterrainfield: '3FB623', mistyterrainfield: 'A86EA5',
			bigtoparena: '693125', volcanicfield: '813232', swampfield: '7E5D4C', rainbowfield: '51C83E', corrosivefield: '56524F',
			corrosivemistfield: 'CA3E92', desertfield: 'FFF5A2', icyfield: '21A5D0', rockyfield: '803936', forestfield: '5A8B56', factoryfield: '565662',
			shortcircuitfield: '000000', wasteland: '4C3340', beach: 'ECC6A0', watersurface: '7FF7F7', underwater: '1048B0', glitchfield: 'FFFFFF',
			murkwatersurface: '86636E', blessedfield: 'BB9B74', deepearth: '181620', fairytalefield: 'F8CDEC', dragonsden: 'C40A00', flowergarden1: '533F13',
			flowergarden2: '533F13', flowergarden3: '533F13', flowergarden4: '533F13', flowergarden5: '533F13', starlightarena: '162C3A', newworld: '030000',
			inversefield: '161616', psychicterrainfield: 'A26DB6', dimensionalfield: '000000', frozendimensionalfield: '7A8CB3', hauntedfield: '211634',
			corruptedcave: '34682E', bewitchedwoods: '0E1A23', colosseum: '3C2B26', infernalfield: '57000D', concertvenue1: '160613', concertvenue2: '160613',
			concertvenue3: '160613', concertvenue4: '160613', backalley: '00000D', city: '34302C', deuxfinalis: 'FDFDFD'
		};
		var FIELD_WEATHER = {
			mountain: ['sunnyday'], snowymountain: ['sunnyday', 'hail', 'snowscape'], desertfield: ['sunnyday', 'sandstorm'],
			skyfield: ['sunnyday', 'raindance', 'sandstorm', 'hail', 'snowscape'], icyfield: ['hail', 'snowscape'], beach: ['sandstorm'],
			frozendimensionalfield: ['hail']
		};
		var FIELD_SIDE = {
			mountain: { tailwind: 6 }, snowymountain: { tailwind: 6 }, volcanictop: { tailwind: 6 }, skyfield: { tailwind: 8 },
			desertfield: { arenitewall: 8 }, rockyfield: { arenitewall: 8 }, beach: { arenitewall: 8 }
		};
		var FIELD_PSEUDO = {
			chessboard: ['trickroom'], starlightarena: ['trickroom', 'magicroom', 'wonderroom'], newworld: ['trickroom', 'magicroom', 'wonderroom'],
			psychicterrainfield: ['trickroom', 'magicroom', 'wonderroom', 'gravity'], forestfield: ['grassyterrain'], bewitchedwoods: ['grassyterrain']
		};

		var TYPES = [
			'normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel',
			'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark', 'fairy', 'stellar'
		];

		var DexViews = window.DexViews = {
			layers: {},
			loading: {},
			failed: {},
			views: {},
			custom: { Pokedex: {}, Moves: {}, Items: {}, Abilities: {} },
			sprites: {},
			itemSprites: {},
			typeSprites: {},
			types: {},
			current: null,
			query: null,
			genOf: genOf,
			load: loadDex,
			loadTables: loadTables,
			worlds: {},
			setWorlds: function (worlds) {
				DexViews.worlds = worlds;
				knowWorlds();
			},
			draft: draftView,
			mergeEffect: mergeEffect,
			tierData: tierData,
			typeSprite: function (view, id) { return view.images[view.typeSprites[id]] || null; },
			imageURL: imageURL,
			indexSearch: indexSearch
		};
		var unindexed = [];
		var drafts = 0;
		var tableParts = {};
		var tableNames = {};
		var worldGens = {};
		var worldFailed = {};
		var worldsAsked = false;
		var knowWorlds;
		var worldsKnown = new Promise(function (resolve) { knowWorlds = resolve; });

		function genOf(mod) {
			var gen = /^gen(\d)/.exec(mod);
			return gen ? Number(gen[1]) : 9;
		}

		function fetchLayer(hash, dexid) {
			if (!DexViews.layers[hash]) {
				DexViews.layers[hash] = new Promise(function (resolve, reject) {
					$.getJSON(Dex.resourcePrefix + 'dexes/' + hash + '.json').done(resolve).fail(function () {
						if (!dexid || !DexViews.query) return reject(new Error("The dex " + hash + " is not available."));
						DexViews.query(dexid).then(resolve, reject);
					});
				});
			}
			return DexViews.layers[hash];
		}

		function loadView(hash, dexid) {
			if (DexViews.views[hash]) return Promise.resolve(DexViews.views[hash]);
			if (!DexViews.loading[hash]) {
				DexViews.loading[hash] = fetchLayer(hash, dexid).then(function (layer) {
					var parentids = layer.parentids || [];
					var world = layer.world ? loadView(layer.world, layer.worldid) : layer.tables ? null : loadWorld(genOf(layer.mod));
					return Promise.all((layer.parents || []).map(function (parent, i) {
						return loadView(parent, parentids[i]);
					}).concat(world)).then(function (parents) {
						return register(hash, layer, parents.slice(0, -1));
					});
				});
				DexViews.loading[hash].then(null, function () {
					delete DexViews.loading[hash];
					delete DexViews.layers[hash];
					DexViews.failed[hash] = true;
				});
			}
			return DexViews.loading[hash];
		}

		var escaping = false;

		function within(view, fn, self, args) {
			var previous = DexViews.current;
			DexViews.current = view;
			try {
				return fn.apply(self, args);
			} finally {
				DexViews.current = previous;
			}
		}

		function loadDex(summary) {
			return loadView(summary.hash, summary.id).then(function (view) {
				return loadParts(['learnsets']).then(function () {
					if (!summary.hosted || view.hosted === summary.hosted || !loadWorker()) return view;
					view.hosted = summary.hosted;
					return loadWorker().then(function () {
						return window.DexWorker.tables(summary);
					}).then(function (tables) {
						overlay(view, tables);
						return view;
					}, function () {
						view.hosted = null;
						return view;
					});
				});
			});
		}

		function loadWorld(gen) {
			if (worldGens[gen]) return null;
			if (!window.app && !worldsAsked) {
				worldsAsked = true;
				$.getJSON(Dex.resourcePrefix + 'dexes/gens.json').done(DexViews.setWorlds).fail(function () { knowWorlds(); });
			}
			return worldsKnown.then(function () {
				var hash = DexViews.worlds['gen' + gen];
				for (var i = gen + 1; i <= 9; i++) {
					if (hash && DexViews.worlds['gen' + i]) fetchLayer(DexViews.worlds['gen' + i], 'gen' + i).then(null, function () {});
				}
				return hash ? loadView(hash, 'gen' + gen) : null;
			});
		}

		function loadParts(names) {
			return Promise.all(names.map(function (name) {
				var hash = tableNames[name];
				if (!hash) return null;
				if (!tableParts[hash]) {
					tableParts[hash] = new Promise(function (resolve) {
						$.getJSON(Dex.resourcePrefix + 'dexes/' + hash + '.json').done(resolve).fail(function () {
							delete tableParts[hash];
							resolve(null);
						});
					});
				}
				return tableParts[hash].then(function (data) {
					if (!data || tableNames[name] !== hash) return;
					var path = name.split('.');
					(path.length > 1 ? BattleTeambuilderTable[path[0]] : BattleTeambuilderTable)[path[path.length - 1]] = data;
					delete tableNames[name];
				});
			}));
		}

		function tablesOf(format) {
			var search = new window.DexSearch().getTypedSearch('pokemon', format);
			var key = search.getTableKey();
			var gen = 'gen' + search.dex.gen;
			var names = ['learnsets', 'metagameBans', key.replace(/doubles$/, '') + '.learnsets'];
			for (var name in tableNames) {
				var id = name.split('.')[0];
				if (name.endsWith('.metagameBans') && (id === key || id === 'bh' || id.startsWith(gen))) names.push(name);
			}
			return names.filter(function (name) { return tableNames[name]; });
		}

		function loadTables(format) {
			var summary = DexViews.formats && DexViews.formats[toID(format)];
			var gen = summary ? genOf(summary.mod) : genOf(toID(format));
			var world = loadWorld(gen);
			if (world) {
				return world.then(function () {
					return worldGens[gen] ? loadParts(tablesOf(format)) : null;
				});
			}
			var names = tablesOf(format);
			return names.length ? loadParts(names) : null;
		}

		function merge(view, source, attributes) {
			var tables = ['Pokedex', 'Moves', 'Abilities', 'Items', 'TypeChart', 'FormatsData', 'images', 'itemSprites', 'typeSprites'];
			for (var i = 0; i < tables.length; i++) {
				var table = source[tables[i]];
				for (var id in table) {
					view[tables[i]][id] = attributes && typeof table[id] === 'object' ?
						$.extend({}, view[tables[i]][id], table[id]) : table[id];
				}
			}
			for (var id in source.Learnsets) {
				view.Learnsets[id] = {
					learnset: $.extend({}, attributes && view.Learnsets[id] && view.Learnsets[id].learnset, source.Learnsets[id].learnset)
				};
			}
			for (var id in source.sprites) view.sprites[id] = $.extend({}, view.sprites[id], source.sprites[id]);
		}

		function plain(value, depth) {
			if (typeof value === 'string') return /[<>&"\\]/.test(value) ? undefined : value;
			if (typeof value === 'number') return isFinite(value) ? value : undefined;
			if (typeof value === 'boolean' || value === null) return value;
			if (!value || typeof value !== 'object' || depth > 6) return undefined;
			var out = Array.isArray(value) ? [] : {};
			for (var key in value) {
				var item = plain(value[key], depth + 1);
				if (item === undefined || key === '__proto__' || /[<>&"\\]/.test(key)) continue;
				if (Array.isArray(out)) out.push(item);
				else out[key] = item;
			}
			return out;
		}

		function overlay(view, tables) {
			tables = plain(tables, 0);
			if (!$.isPlainObject(tables) || JSON.stringify(tables).length > 2000000) return;
			var source = {};
			$.each(['Pokedex', 'Moves', 'Abilities', 'Items', 'TypeChart', 'FormatsData'], function (i, table) {
				source[table] = {};
				for (var id in tables[table]) {
					if (toID(id) === id && $.isPlainObject(tables[table][id])) source[table][id] = tables[table][id];
				}
			});
			merge(view, source, true);
			for (var id in tables.Learnsets) {
				var learnset = tables.Learnsets[id].learnset;
				if (toID(id) === id && $.isPlainObject(learnset)) view.Learnsets[id] = { learnset: learnset };
			}
			delete Dex.moddedDexes[view.modid];
			view.dex = makeDex(view);
			inject(view);
		}

		function mergeTiers(parents) {
			var table = window.BattleTeambuilderTable || {};
			var original = {
				tier: table.overrideTier || {}, natDexTier: (table.gen9natdex || {}).overrideTier || {}, doublesTier: (table.gen9doubles || {}).overrideTier || {}
			};
			var merged = {};
			var taken = {};
			for (var i = 0; i < parents.length; i++) {
				for (var id in parents[i].FormatsData) {
					var entry = parents[i].FormatsData[id];
					var target = merged[id] || (merged[id] = {});
					var done = taken[id] || (taken[id] = {});
					for (var key in entry) {
						if (done[key]) continue;
						target[key] = entry[key];
						if (!original[key] || original[key][id] !== entry[key]) done[key] = true;
					}
				}
			}
			return merged;
		}

		function register(hash, layer, parents) {
			var gen = genOf(layer.mod);
			if (layer.tables) {
				var tables = window.BattleTeambuilderTable || (window.BattleTeambuilderTable = {});
				for (var key in layer.tables) {
					if (key) tables[key] = layer.tables[key];
					else $.extend(tables, layer.tables[key]);
				}
				$.extend(tableNames, layer.parts);
				worldGens[gen] = true;
			}
			var view = {
				hash: layer.hash, dexid: layer.dexid, name: layer.name, mod: layer.mod, gen: gen,
				modid: 'gen' + gen + 'dex' + layer.hash, species: {},
				Pokedex: {}, Learnsets: {}, FormatsData: {}, Moves: {}, Abilities: {}, Items: {}, TypeChart: {},
				sprites: {}, itemSprites: {}, typeSprites: {}, images: {}, origins: {}, evolutions: {}, missingSprites: layer.missingSprites || {}
			};
			for (var i = parents.length - 1; i >= 0; i--) merge(view, parents[i], true);
			for (var k = parents.length - 1; k >= 0; k--) $.extend(view.evolutions, parents[k].evolutions);
			$.extend(view.evolutions, layer.evolutions);
			for (var j = parents.length - 1; j >= 0; j--) $.extend(view.origins, parents[j].origins);
			for (var id in layer.Pokedex) {
				var standard = window.BattlePokedex && BattlePokedex[id] && BattlePokedex[id].exists !== false && !DexViews.custom.Pokedex[id];
				if (layer.origins && layer.origins[id]) view.origins[id] = layer.origins[id];
				else if (!view.origins[id] && !standard) view.origins[id] = layer.name;
			}
			if (gen === 9 && parents.length > 1) view.FormatsData = mergeTiers(parents);
			merge(view, layer, false);
			for (var i = 0; i < layer.species.length; i++) view.species[layer.species[i]] = 1;
			view.dex = makeDex(view);
			inject(view);
			DexViews.views[hash] = DexViews.views[layer.hash] = view;
			return view;
		}

		function mergeEffect(target, fields, keepNull) {
			for (var key in fields) {
				var value = fields[key];
				if (value === null && !keepNull) {
					delete target[key];
				} else if ($.isPlainObject(value)) {
					var merged = $.isPlainObject(target[key]) && ['megaStone', 'boosts', 'boost', 'anim'].indexOf(key) < 0 ? $.extend({}, target[key]) : {};
					target[key] = mergeEffect(merged, value, keepNull);
				} else {
					target[key] = value;
				}
			}
			return target;
		}

		function draftType(view, id, fields) {
			var data = $.extend({}, view.TypeChart[id], { damageTaken: $.extend({}, view.dex.types.get(id).damageTaken) });
			for (var source in fields.damageTaken) data.damageTaken[source] = TYPE_CODES[fields.damageTaken[source]];
			return data;
		}

		function draftView(view, pokemon, previous, effects) {
			if (previous && previous.draftOf) {
				delete Dex.moddedDexes[previous.modid];
				delete BattleTeambuilderTable[previous.modid];
			}
			var draft = $.extend({}, view, {
				draftOf: view, modid: view.modid + 'draft' + (++drafts), Pokedex: $.extend({}, view.Pokedex), Learnsets: $.extend({}, view.Learnsets),
				Moves: $.extend({}, view.Moves), Abilities: $.extend({}, view.Abilities), Items: $.extend({}, view.Items), TypeChart: $.extend({}, view.TypeChart),
				evolutions: $.extend({}, view.evolutions)
			});
			$.each(effects || {}, function (table, entries) {
				if (!draft[table]) return;
				for (var id in entries) {
					if (table === 'TypeChart') {
						draft.TypeChart[id] = draftType(view, id, entries[id]);
						continue;
					}
					var fields = $.extend({}, entries[id]);
					$.each(['name', 'inheritsFrom', 'slots', 'events', 'spriteFrom'], function (i, key) { delete fields[key]; });
					var data = view[table][id] || window[GLOBALS[table][0]][id] || {};
					draft[table][id] = mergeEffect($.extend(true, {}, data), fields);
				}
			});
			for (var id in pokemon) {
				var fields = $.extend({}, pokemon[id]);
				var learnset = fields.learnset;
				delete fields.learnset;
				delete fields.name;
				if ('requiredItem' in fields) fields.requiredItems = fields.requiredItem ? [fields.requiredItem] : null;
				if (!$.isEmptyObject(fields)) {
					draft.Pokedex[id] = $.extend({}, view.Pokedex[id] || view.dex.species.get(id), view.evolutions[id], fields);
					delete draft.evolutions[id];
				}
				if (!learnset) continue;
				var moves = $.extend({}, DexViews.learnsetOf(view, id));
				for (var moveid in learnset) {
					if (learnset[moveid]) moves[moveid] = learnset[moveid];
					else delete moves[moveid];
				}
				draft.Learnsets[id] = { learnset: moves };
			}
			draft.dex = makeDex(draft);
			return draft;
		}

		function tierData(view, species) {
			var data = view.FormatsData[species.id];
			if (data && (data.tier || data.doublesTier || data.natDexTier) || !DexViews.custom.Pokedex[species.id]) return data || {};
			var base = toID(species.battleOnly || species.baseSpecies);
			return (base !== species.id && view.FormatsData[base]) || data || {};
		}

		function makeDex(view) {
			var overrideTier = {};
			for (var id in view.FormatsData) {
				if (view.FormatsData[id].tier) overrideTier[id] = view.FormatsData[id].tier;
			}
			BattleTeambuilderTable[view.modid] = {
				overrideSpeciesData: {}, overrideMoveData: {}, overrideItemData: {}, overrideAbilityData: {}, overrideTier: overrideTier
			};
			var dex = Dex.mod(view.modid);
			dex.dexView = view;

			var getSpecies = dex.species.get;
			dex.species.get = function (name) {
				var id = toID(name);
				var data = view.Pokedex[id];
				var links = view.evolutions[id];
				if (!data && !links) return getSpecies(name);
				if (!dex.cache.Species.hasOwnProperty(id)) {
					data = $.extend({}, data || getSpecies(name), links, { id: id });
					data.tier = tierData(view, data).tier || data.tier || 'Illegal';
					data.nfe = !!(data.evos && data.evos.some(function (evo) { return view.species[toID(evo)]; }));
					dex.cache.Species[id] = new window.Species(id, data.name, data);
				}
				return dex.cache.Species[id];
			};

			$.each({
				moves: [view.Moves, 'Moves', window.Move],
				items: [view.Items, 'Items', window.Item],
				abilities: [view.Abilities, 'Abilities', window.Ability]
			}, function (key, info) {
				var get = dex[key].get;
				dex[key].get = function (name) {
					var id = toID(name);
					var data = info[0][id];
					if (!data) return get(name);
					if (!dex.cache[info[1]].hasOwnProperty(id)) dex.cache[info[1]][id] = new info[2](id, data.name, data);
					return dex.cache[info[1]][id];
				};
			});

			var getType = dex.types.get;
			dex.types.get = function (name) {
				var id = toID(name);
				if (!view.TypeChart[id]) return getType(name);
				if (!dex.cache.Types.hasOwnProperty(id)) {
					var typeName = view.TypeChart[id].name || id.charAt(0).toUpperCase() + id.slice(1);
					dex.cache.Types[id] = $.extend({}, Dex.types.get(typeName), view.TypeChart[id], {
						id: id, name: typeName, exists: true, effectType: 'Type'
					});
				}
				return dex.cache.Types[id];
			};
			var typeNames = dex.types.names;
			dex.types.names = function () {
				var names = typeNames().slice();
				for (var id in view.TypeChart) {
					var typeName = dex.types.get(id).name;
					if (!names.includes(typeName) && TYPES.indexOf(id) < 0) names.push(typeName);
				}
				return names.filter(function (name) { return !dex.types.get(name).isNonstandard; });
			};

			var getText = dex.text.get;
			dex.text.get = function (effect, lang) {
				var table = { Move: view.Moves, Ability: view.Abilities, Item: view.Items }[effect && effect.effectType];
				var data = table && table[effect.id];
				if (!data || !(data.desc || data.shortDesc)) return getText(effect, lang);
				var escape = escaping ? BattleLog.escapeHTML : function (text) { return text; };
				return { name: effect.name, desc: escape(data.desc || data.shortDesc), shortDesc: escape(data.shortDesc || data.desc) };
			};
			return dex;
		}

		function inject(view) {
			var added = [];
			$.each(GLOBALS, function (table, info) {
				var data = window[info[0]] || (window[info[0]] = {});
				for (var id in view[table]) {
					if (data[id] && data[id].exists !== false && !DexViews.custom[table][id]) continue;
					if (!data[id] || data[id].exists === false) added.push([id, info[1]]);
					var entry = $.extend({}, view[table][id]);
					if (table === 'Pokedex') entry.tier = tierData(view, { id: id, baseSpecies: entry.baseSpecies || '' }).tier || entry.tier;
					data[id] = entry;
					DexViews.custom[table][id] = 1;
				}
			});
			for (var id in view.sprites) {
				DexViews.sprites[id] = DexViews.sprites[id] || {};
				for (var kind in view.sprites[id]) {
					var image = view.images[view.sprites[id][kind]];
					if (image) DexViews.sprites[id][kind] = image;
				}
			}
			for (var id in view.itemSprites) {
				if (view.images[view.itemSprites[id]]) DexViews.itemSprites[id] = view.images[view.itemSprites[id]];
			}
			for (var id in view.typeSprites) {
				if (TYPES.indexOf(id) < 0 && view.images[view.typeSprites[id]]) DexViews.typeSprites[id] = view.images[view.typeSprites[id]];
			}
			for (var id in view.TypeChart) {
				if (TYPES.indexOf(id) >= 0 || DexViews.types[id]) continue;
				DexViews.types[id] = true;
				added.push([id, 'type']);
			}
			unindexed = unindexed.concat(added);
			indexSearch();
		}

		function indexSearch() {
			if (!unindexed.length || !window.BattleSearchIndex) return;
			var entries = unindexed.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
			unindexed = [];
			var index = [];
			var offsets = [];
			var moved = [];
			var i = 0;
			var j = 0;
			while (i < BattleSearchIndex.length || j < entries.length) {
				if (j < entries.length && (i >= BattleSearchIndex.length || entries[j][0] < BattleSearchIndex[i][0])) {
					index.push(entries[j]);
					offsets.push('');
					j++;
				} else {
					moved[i] = index.length;
					index.push(BattleSearchIndex[i]);
					offsets.push(BattleSearchIndexOffset[i]);
					i++;
				}
			}
			for (i = 0; i < index.length; i++) {
				if (index[i].length > 2) index[i][2] = moved[index[i][2]];
			}
			window.BattleSearchIndex = index;
			window.BattleSearchIndexOffset = offsets;
		}

		function imageURL(image) {
			return Dex.resourcePrefix + 'sprites/custom/' + image.file;
		}

		function fit(image, width, height) {
			var scale = Math.min(width / image.width, height / image.height);
			return [Math.round(image.width * scale), Math.round(image.height * scale)];
		}

		function spritesOf(view, id) {
			var sprites = view ? view.sprites[id] : DexViews.sprites[id];
			if (!sprites || !view) return sprites;
			var images = {};
			for (var kind in sprites) {
				if (view.images[sprites[kind]]) images[kind] = view.images[sprites[kind]];
			}
			return images;
		}

		function spriteImage(view, species, isFront, shiny, gender, afd) {
			var sprites = spritesOf(view, species.id);
			if (!sprites && species.baseSpecies && species.isCosmeticForme) sprites = spritesOf(view, toID(species.baseSpecies));
			if (!sprites) return null;
			var facings = isFront ? ['front'] : ['back', 'front'];
			for (var i = 0; i < facings.length; i++) {
				var kinds = [];
				if (afd) kinds.push('afd-' + facings[i] + (shiny ? '-shiny' : ''), 'afd-' + facings[i]);
				if (gender === 'F') kinds.push(facings[i] + (shiny ? '-shiny' : '') + '-f');
				kinds.push(facings[i] + (shiny ? '-shiny' : ''), facings[i]);
				for (var j = 0; j < kinds.length; j++) {
					if (sprites[kinds[j]]) return { image: sprites[kinds[j]], flip: i > 0 };
				}
			}
			return null;
		}

		function viewOf(dex) {
			return dex && dex.dexView || null;
		}

		function isRejuvenation(dex) {
			return !!viewOf(dex) && /rejuvenation/.test(viewOf(dex).mod);
		}

		function fieldOf(battle) {
			var field = '';
			if (!isRejuvenation(battle.dex)) return field;
			for (var i = 0; i < battle.pseudoWeather.length; i++) {
				if (FIELDS[toID(battle.pseudoWeather[i][0])]) field = toID(battle.pseudoWeather[i][0]);
			}
			return field;
		}

		var getSpriteData = Dex.getSpriteData;
		Dex.getSpriteData = function (pokemon, isFront, options) {
			var spriteData = getSpriteData.apply(this, arguments);
			var view = null;
			var shiny = options && options.shiny;
			var gender = options && options.gender;
			var species = pokemon;
			if (pokemon instanceof Pokemon) {
				var transform = pokemon.volatiles.transform;
				shiny = transform ? transform[2] : pokemon.shiny;
				gender = transform ? transform[3] : pokemon.gender;
				view = viewOf(pokemon.side.battle.dex);
				species = pokemon.getSpeciesForme();
			}
			species = view ? view.dex.species.get(species) : Dex.species.get(species);
			var found = spriteImage(view, species, isFront, shiny, gender, Dex.afdMode || options && options.afd);
			if (!found) return spriteData;
			var size = fit(found.image, 96, 96);
			spriteData.url = imageURL(found.image) + (found.flip ? '#flip' : '');
			spriteData.w = size[0];
			spriteData.h = size[1];
			spriteData.y = found.image.y || 0;
			spriteData.pixelated = !!found.image.pixelated;
			if (found.image.gen) spriteData.gen = found.image.gen;
			return spriteData;
		};

		var getPokemonIcon = Dex.getPokemonIcon;
		Dex.getPokemonIcon = function (pokemon, facingLeft) {
			var icon = getPokemonIcon.apply(this, arguments);
			if (!pokemon || typeof pokemon === 'string' && pokemon.startsWith('pokeball')) return icon;
			var id = toID(pokemon);
			if (typeof pokemon !== 'string') {
				if (pokemon.speciesForme) id = toID(pokemon.speciesForme);
				if (pokemon.species) id = toID(pokemon.species);
				if (pokemon.volatiles && pokemon.volatiles.formechange && !pokemon.volatiles.transform) {
					id = toID(pokemon.volatiles.formechange[1]);
				}
			}
			var view = pokemon instanceof Pokemon ? viewOf(pokemon.side.battle.dex) : DexViews.current;
			var ids = window.BattlePokedex && BattlePokedex[id] && !DexViews.custom.Pokedex[id] ? [id] : [id, toID((view ? view.dex : Dex).species.get(id).baseSpecies)];
			var image = null;
			for (var i = 0; i < ids.length && !image; i++) {
				var sprites = spritesOf(view, ids[i]) || !(view && view.species[ids[i]]) && spritesOf(null, ids[i]);
				image = sprites && (pokemon.gender === 'F' && sprites['icon-f'] || sprites.icon);
			}
			if (!image) return icon;
			var size = image.width <= 40 && image.height <= 32 ? [image.width, image.height] : fit(image, 40, 30);
			var end = icon.indexOf(';');
			return 'background:transparent url(' + imageURL(image) + ') no-repeat center / ' + size[0] + 'px ' + size[1] + 'px' +
				(image.pixelated ? ';image-rendering:pixelated' : '') + (end < 0 ? '' : icon.slice(end));
		};

		function animatedSprite(set, dex) {
			if (Dex.prefs('noanim') || Dex.prefs('nogif')) return '';
			if (Dex.getTeambuilderSpriteData(set, dex || Dex).spriteDir !== 'sprites/gen5') return '';
			var data = getSpriteData.call(Dex, set.species, true, { gen: 5, shiny: set.shiny, gender: set.gender, noScale: true });
			if (!/\/gen5ani/.test(data.url)) return '';
			return 'background-image:url(' + data.url + ');background-position:' + (10 + (96 - data.w) / 2) + 'px ' +
				(5 + (96 - data.h) / 2) + 'px;background-repeat:no-repeat';
		}

		var getTeambuilderSprite = Dex.getTeambuilderSprite;
		Dex.getTeambuilderSprite = function (set, dex) {
			if (!set || !set.species) return getTeambuilderSprite.apply(this, arguments);
			var view = viewOf(dex);
			var species = (view ? view.dex : Dex).species.get(set.species);
			var found = spriteImage(view, species, true, set.shiny, set.gender, Dex.afdMode);
			if (!found) return animatedSprite(set, dex) || getTeambuilderSprite.apply(this, arguments);
			var size = fit(found.image, 96, 96);
			return 'background-image:url(' + imageURL(found.image) + ');background-position:' + (10 + (96 - size[0]) / 2) + 'px ' +
				(5 + (96 - size[1]) / 2) + 'px;background-repeat:no-repeat;background-size:' + size[0] + 'px ' + size[1] + 'px' +
				(found.image.pixelated ? ';image-rendering:pixelated' : '');
		};

		var getItemIcon = Dex.getItemIcon;
		Dex.getItemIcon = function (item) {
			var id = item && toID(typeof item === 'string' ? item : item.id || item.name);
			var view = DexViews.current;
			var image = id && (view && view.Items[id] ? view.images[view.itemSprites[id]] : DexViews.itemSprites[id]);
			if (!image) return getItemIcon.apply(this, arguments);
			var size = fit(image, 24, 24);
			return 'background:transparent url(' + imageURL(image) + ') no-repeat center / ' + size[0] + 'px ' + size[1] + 'px' +
				(image.pixelated ? ';image-rendering:pixelated' : '');
		};

		var getTypeIcon = Dex.getTypeIcon;
		Dex.getTypeIcon = function (type, b) {
			var id = toID(type);
			var view = DexViews.current;
			var image = view && view.TypeChart[id] ? view.images[view.typeSprites[id]] : TYPES.indexOf(id) < 0 && DexViews.typeSprites[id];
			if (image) {
				var size = fit(image, 32, 14);
				return '<img src="' + imageURL(image) + '" alt="' + BattleLog.escapeHTML(Dex.types.get(type).name || id) + '" width="' + size[0] + '" height="' + size[1] + '" class="pixelated' + (b ? ' b' : '') + '" />';
			}
			return getTypeIcon.call(this, TYPES.indexOf(id) < 0 ? '???' : type, b);
		};

		var mod = Dex.mod;
		Dex.mod = function (modid) {
			if (!worldGens[genOf(modid)]) return this;
			return mod.apply(this, arguments);
		};

		var tooltipsLoading = null;
		function loadWorker() {
			if (!tooltipsLoading && window.BattleRoom && window.Worker && window.crypto && crypto.subtle) {
				tooltipsLoading = Promise.resolve($.ajax({ url: Dex.resourcePrefix + 'js/oldclient/battle-dex-tooltips.js', dataType: 'script', cache: true }));
			}
			return tooltipsLoading;
		}
		DexViews.loadWorker = loadWorker;
		var runMajor = Battle.prototype.runMajor;
		Battle.prototype.runMajor = function (args, kwArgs, preempt) {
			var gen = args[0] === 'gen' && parseInt(args[1], 10);
			var world = gen && !worldFailed[gen] && loadWorld(gen);
			if (world) {
				var paused = this;
				var resume = function () {
					worldFailed[gen] = !worldGens[gen];
					paused.loadingDex = false;
					paused.add();
				};
				this.currentStep--;
				this.atQueueEnd = this.loadingDex = true;
				world.then(resume, resume);
				return;
			}
			if (args[0] !== 'dex') return runMajor.apply(this, arguments);
			var hash = args[1];
			if (DexViews.views[hash]) {
				this.dex = DexViews.views[hash].dex;
				loadWorker();
				return;
			}
			if (DexViews.failed[hash]) return;
			var battle = this;
			var resume = function () {
				battle.loadingDex = false;
				battle.add();
			};
			this.currentStep--;
			this.atQueueEnd = this.loadingDex = true;
			loadView(hash).then(resume, resume);
		};
		var seekTurn = Battle.prototype.seekTurn;
		Battle.prototype.seekTurn = function (turn) {
			if (!this.loadingDex || !(turn > 0)) return seekTurn.apply(this, arguments);
			this.scene.animationOff();
			this.seeking = Math.floor(turn);
		};

		var runMinor = Battle.prototype.runMinor;
		Battle.prototype.runMinor = function (args, kwArgs) {
			runMinor.apply(this, arguments);
			if (args[0] === '-status' && STATUSES[args[2]]) {
				var poke = this.getPokemon(args[1]);
				if (poke) this.scene.resultAnim(poke, STATUSES[args[2]], args[2]);
			}
			if (!isRejuvenation(this.dex)) return;
			if (args[0] === '-item' || args[0] === '-enditem') {
				[args[1], kwArgs.of].forEach(function (ident) {
					var holder = ident && this.getPokemon(ident);
					if (holder) this.scene.updateStatbar(holder);
				}, this);
			}
			var field = fieldOf(this);
			var id = Dex.getEffect(args[0] === '-sidestart' ? args[2] : args[1]).id;
			if (args[0] === '-fieldstart') {
				for (var i = 0; i < this.pseudoWeather.length; i++) {
					var weather = this.pseudoWeather[i];
					if (toID(weather[0]) !== id) continue;
					if (FIELDS[id] || id + 'field' === field) weather[1] = weather[2] = 0;
					if (FIELD_PSEUDO[field] && FIELD_PSEUDO[field].indexOf(id) >= 0) {
						weather[1] = 8;
						weather[2] = 0;
					}
				}
			} else if (args[0] === '-weather' && !kwArgs.upkeep && FIELD_WEATHER[field] && FIELD_WEATHER[field].indexOf(this.weather) >= 0) {
				this.weatherTimeLeft = 8;
				this.weatherMinTimeLeft = 0;
			} else if (args[0] === '-weather' && !kwArgs.upkeep && !kwArgs.from && this.weather === 'deltastream' && FIELD_SIDE[field]) {
				this.weatherTimeLeft = FIELD_SIDE[field].tailwind || 0;
			} else if (args[0] === '-sidestart' && (FIELD_SIDE[field] && FIELD_SIDE[field][id] || id === 'arenitewall')) {
				this.getSide(args[1]).sideConditions[id][2] = FIELD_SIDE[field] && FIELD_SIDE[field][id] || 5;
			} else {
				return;
			}
			this.scene.updateWeather();
		};

		whenLoaded(['BattleRoom'], function () {
			var hostLoading = null;
			var receive = window.BattleRoom.prototype.receive;
			window.BattleRoom.prototype.receive = function (data) {
				var room = this;
				var hosted = data.split('\n').filter(function (line) {
					return line.slice(0, 12) === '|hostbattle|' || line.slice(0, 11) === '|hostcheck|' || line.slice(0, 5) === '|sim|';
				});
				if (!hosted.length) return receive.apply(this, arguments);
				if (!hostLoading) {
					hostLoading = $.ajax({ url: Dex.resourcePrefix + 'js/oldclient/battle-dex-host.js', dataType: 'script', cache: true });
				}
				hostLoading.then(function () {
					hosted.forEach(function (line) { window.DexHost.receive(room, line); });
				});
				data = data.split('\n').filter(function (line) { return hosted.indexOf(line) < 0; }).join('\n');
				if (data) receive.call(this, data);
			};
			var remove = window.BattleRoom.prototype.remove;
			window.BattleRoom.prototype.remove = function () {
				if (window.DexHost) window.DexHost.stop(this.id);
				return remove.apply(this, arguments);
			};
		});

		whenLoaded(['BattleSearch'], function () {
			var renderRow = window.BattleSearch.prototype.renderRow;
			window.BattleSearch.prototype.renderRow = function () {
				return within(viewOf(this.engine && this.engine.dex), renderRow, this, arguments);
			};
		});

		whenLoaded(['BattleTooltips'], function () {
			var showTooltip = window.BattleTooltips.prototype.showTooltip;
			window.BattleTooltips.prototype.showTooltip = function () {
				var previous = escaping;
				escaping = true;
				try {
					return within(viewOf(this.battle && this.battle.dex), showTooltip, this, arguments);
				} finally {
					escaping = previous;
				}
			};
		});

		whenLoaded(['BattleScene', 'BattleMoveAnims', 'BattleEffects'], function () {
			var has = function (object, key) { return Object.prototype.hasOwnProperty.call(object, key); };
			var number = function (min, max) {
				return function (value) { return typeof value === 'number' && value >= min && value <= max; };
			};
			var oneOf = function (options) { return function (value) { return options.indexOf(value) >= 0; }; };
			var exact = function (fields, required) {
				return function (value) {
					if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
					for (var i = 0; i < required.length; i++) {
						if (value[required[i]] === undefined) return false;
					}
					for (var key in value) {
						if (!has(fields, key) || !fields[key](value[key])) return false;
					}
					return true;
				};
			};
			var time = number(0, 3000);
			var offset = number(-600, 600);
			var scale = number(0, 6);
			var who = oneOf(['attacker', 'defender']);
			var ease = oneOf(['linear', 'swing', 'decel', 'accel', 'ballistic', 'ballistic2', 'ballistic2Back', 'ballistic2Under', 'ballisticUp']);
			var after = oneOf(['fade', 'explode']);
			var color = function (value) { return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value); };
			var moveName = function (value) { return typeof value === 'string'; };
			var place = exact({
				of: who, x: offset, left: offset, y: offset, z: offset, scale: scale, xscale: scale, yscale: scale, opacity: number(0, 1), time: time
			}, ['of']);
			var at = function (value) { return place(value) && (value.x === undefined || value.left === undefined); };
			var STEPS = {
				move: exact({ move: moveName, on: who }, []),
				effect: exact({
					effect: function (value) { return typeof value === 'string' && has(BattleEffects, value) && !!BattleEffects[value].url; },
					from: at, to: at, ease: ease, after: after
				}, ['from', 'to']),
				copy: exact({ copy: who, from: at, to: at, ease: ease, after: after }, ['from', 'to']),
				sprite: exact({ sprite: who, to: at, ease: ease, delay: time }, ['to']),
				background: exact({
					background: function (value) {
						if (Array.isArray(value)) return value.length === 2 && color(value[0]) && color(value[1]);
						return color(value) || exact({ fx: oneOf(['bg-space.jpg', 'weather-electricterrain.png', 'weather-hail.png',
							'weather-psychicterrain.png', 'weather-raindance.jpg', 'weather-sunnyday.jpg', 'weather-trickroom.png']) }, ['fx'])(value);
					},
					duration: time, opacity: number(0, 1), delay: time
				}, ['duration']),
				wait: exact({ wait: time }, [])
			};
			var steps = function (value) {
				return Array.isArray(value) && value.length <= 32 && value.every(function (step) {
					var kinds = Object.keys(STEPS).filter(function (kind) { return step && typeof step === 'object' && has(step, kind); });
					return kinds.length === 1 && STEPS[kinds[0]](step);
				});
			};
			var checkAnim = function (anim) {
				if (typeof anim === 'string') return true;
				if (!exact({ steps: steps, prepare: function (value) { return moveName(value) || steps(value); } }, ['steps'])(anim)) return false;
				var all = anim.steps.concat(Array.isArray(anim.prepare) ? anim.prepare : []);
				return anim.steps.length > 0 && all.length <= 32 && all.filter(function (step) { return step.move !== undefined; }).length <= 3;
			};
			var moveAnim = function (id) { return has(BattleMoveAnims, id) ? BattleMoveAnims[id] : BattleMoveAnims['tackle']; };
			var playAnim = function (scene, anim, sprites, preparing) {
				if (typeof anim === 'string') return ((preparing && moveAnim(anim).prepareAnim) || moveAnim(anim).anim)(scene, sprites);
				var sprite = function (name) { return name === 'attacker' ? sprites[0] : sprites[1]; };
				var pos = function (at) {
					var of = sprite(at.of);
					var result = { x: at.left !== undefined ? of.leftof(at.left) : of.x + (at.x || 0), y: of.y + (at.y || 0), z: of.behind(at.z || 0) };
					['scale', 'xscale', 'yscale', 'opacity', 'time'].forEach(function (key) {
						if (at[key] !== undefined) result[key] = at[key];
					});
					return result;
				};
				var moved = [];
				(preparing ? anim : anim.steps).forEach(function (step) {
					if (step.move !== undefined) {
						moveAnim(step.move).anim(scene, step.on === 'attacker' ? [sprites[0], sprites[0]] : sprites);
					} else if (step.effect !== undefined || step.copy !== undefined) {
						scene.showEffect(step.copy ? sprite(step.copy).sp : step.effect, pos(step.from), pos(step.to), step.ease || 'linear', step.after);
					} else if (step.sprite !== undefined) {
						if (step.delay) sprite(step.sprite).delay(step.delay);
						sprite(step.sprite).anim(pos(step.to), step.ease || 'linear');
						if (moved.indexOf(sprite(step.sprite)) < 0) moved.push(sprite(step.sprite));
					} else if (step.background !== undefined) {
						var background = step.background;
						if (Array.isArray(background)) background = 'linear-gradient(' + background[0] + ' 30%, ' + background[1] + ')';
						if (background.fx) background = "url('" + Dex.fxPrefix + background.fx + "')";
						scene.backgroundEffect(background, step.duration, step.opacity === undefined ? 1 : step.opacity, step.delay || 0);
					} else {
						scene.wait(step.wait);
					}
				});
				if (preparing) return;
				(Array.isArray(anim.prepare) ? anim.prepare : []).forEach(function (step) {
					if (step.sprite !== undefined && moved.indexOf(sprite(step.sprite)) < 0) moved.push(sprite(step.sprite));
				});
				moved.forEach(function (each) { each.anim({ time: 300 }); });
			};

			var runMoveAnim = window.BattleScene.prototype.runMoveAnim;
			window.BattleScene.prototype.runMoveAnim = function (moveid, participants) {
				var view = viewOf(this.battle.dex);
				var anim = view && view.Moves[moveid] && view.Moves[moveid].anim;
				if (!anim || !this.animating || this.acceleration >= 3 || !checkAnim(anim)) return runMoveAnim.apply(this, arguments);
				var sprites = participants.map(function (pokemon) { return pokemon.sprite; });
				playAnim(this, anim, [sprites[0], sprites[1] || sprites[0]].concat(sprites.slice(2)));
			};
			var runPrepareAnim = window.BattleScene.prototype.runPrepareAnim;
			window.BattleScene.prototype.runPrepareAnim = function (moveid, attacker, defender) {
				if (!this.animating || this.acceleration >= 3) return;
				var view = viewOf(this.battle.dex);
				var anim = view && view.Moves[moveid] && view.Moves[moveid].anim;
				if (anim && checkAnim(anim)) {
					var prepare = typeof anim === 'string' ? moveAnim(anim).prepareAnim && anim : anim.prepare;
					if (prepare) playAnim(this, prepare, [attacker.sprite, defender.sprite], true);
					return;
				}
				if (!has(BattleMoveAnims, moveid)) return;
				return runPrepareAnim.apply(this, arguments);
			};
		});

		whenLoaded(['PokemonSprite'], function () {
			var updateStatbar = window.PokemonSprite.prototype.updateStatbar;
			window.PokemonSprite.prototype.updateStatbar = function (pokemon) {
				updateStatbar.apply(this, arguments);
				if (STATUSES[pokemon.status] && this.$statbar) {
					this.$statbar.find('.status').prepend('<span class="' + pokemon.status + '">' + pokemon.status.toUpperCase() + '</span> ');
				}
				if (!this.$statbar) return;
				this.$statbar.find('.crest').remove();
				if (isRejuvenation(this.scene.battle.dex) && toID(pokemon.item).slice(-5) === 'crest') {
					this.$statbar.children('strong').append(' <img class="crest" src="' + Dex.fxPrefix + 'crest.png" alt="Crest" style="vertical-align:text-bottom;" height="16" width="16" />');
				}
			};
		});

		whenLoaded(['BattleScene'], function () {
			var updateWeather = window.BattleScene.prototype.updateWeather;
			window.BattleScene.prototype.updateWeather = function () {
				var field = fieldOf(this.battle);
				var weathers = this.battle.pseudoWeather;
				if (field) {
					this.battle.pseudoWeather = weathers.filter(function (weather) { return FIELDS[toID(weather[0])]; }).concat(
						weathers.filter(function (weather) { return !FIELDS[toID(weather[0])]; })
					);
					weathers = this.battle.pseudoWeather;
				}
				updateWeather.apply(this, arguments);
				if (!this.animating || !field && !this.$field) return;
				if (!this.$field || !this.$field.parent().length) this.$field = $('<div class="weather"></div>').insertBefore(this.$terrain);
				this.$frame.toggleClass('fielded', !!field);
				this.$field.css({
					background: field ? '#' + FIELDS[field] + ' url(' + Dex.resourcePrefix + 'fx/fields/' + field + '.png) no-repeat scroll left top' : '',
					opacity: !field ? 0 : FIELDS[toID(weathers[weathers.length - 1][0])] ? 0.5 : 0.35
				});
			};
		});

		whenLoaded(['BattleText'], function () {
			window.BattleText.en.Default.ptr = {
				start: "  {POKEMON} was petrified!",
				startFromItem: "  {POKEMON} was petrified by the {ITEM}!",
				alreadyStarted: "  {POKEMON} is already petrified!",
				end: "  {POKEMON} was cured of petrification!",
				endFromItem: "  {POKEMON}'s {ITEM} cured its petrification!",
				damage: "  {POKEMON}'s HP was drained by petrification!"
			};
		});

		$('<style>').text(
			'img[src*="#flip"] { transform: scaleX(-1); }\n' +
			'.statbar span.frb { padding: 1px 2px; border: 0; border-radius: 3px; background: #009AA4; color: #FFFFFF; }\n' +
			'.battle .frbresult strong { color: #FFFFFF; background: #009AA4; }\n' +
			'.status.frb { background: #009AA4; }\n' +
			'.statbar span.ptr { padding: 1px 2px; border: 0; border-radius: 3px; background: #7D7D7D; color: #FFFFFF; }\n' +
			'.battle .ptrresult strong { color: #FFFFFF; background: #7D7D7D; }\n' +
			'.status.ptr { background: #7D7D7D; }\n' +
			'.fielded .electricterrainweather, .fielded .grassyterrainweather, .fielded .mistyterrainweather, .fielded .psychicterrainweather { opacity: 0.5 !important; }\n' +
			'.newmoonweather { background: #594276 url(' + Dex.resourcePrefix + 'fx/weather-newmoon.png) no-repeat scroll left top; color: #5a365b; }\n' +
			'.thunderstormweather { background: #594276 url(' + Dex.resourcePrefix + 'fx/weather-thunderstorm.png) no-repeat scroll left top; color: #5a365b; }\n' +
			'.falloutweather { background: #594276 url(' + Dex.resourcePrefix + 'fx/weather-fallout.png) no-repeat scroll left top; color: #5a365b; }\n' +
			'.stickyterrainweather { background: #82448a url(' + Dex.resourcePrefix + 'fx/weather-stickyterrain.png) no-repeat scroll left top; color: #6c2d6e; }\n'
		).appendTo('head');
	});

})();
