(function ($) {
	var BOOT = [
		"var urls = {}, workers = {};",
		"function reply(id, data) { parent.postMessage({ id: id, data: data }, '*'); }",
		"addEventListener('message', function (event) {",
		"\tif (event.source !== parent) return;",
		"\tvar data = event.data;",
		"\tif (data.bundle) {",
		"\t\turls[data.mod] = URL.createObjectURL(new Blob([data.bundle], { type: 'text/javascript' }));",
		"\t\treturn reply(data.id, {});",
		"\t}",
		"\tvar worker = workers[data.mod];",
		"\ttry {",
		"\t\tif (!worker) worker = workers[data.mod] = new Worker(urls[data.mod]);",
		"\t} catch (err) {",
		"\t\treturn reply(data.id, { failed: true });",
		"\t}",
		"\tvar done = false;",
		"\tfunction stop() { worker.terminate(); if (workers[data.mod] === worker) delete workers[data.mod]; }",
		"\tfunction finish(result) { if (done) return; done = true; clearTimeout(timer); reply(data.id, result); }",
		"\tworker.onmessage = function (e) { finish(e.data); };",
		"\tworker.onerror = function () { stop(); finish({ crashed: true }); };",
		"\tvar timer = setTimeout(function () { stop(); finish({ timeout: true }); }, data.deadline);",
		"\tworker.postMessage(data.message);",
		"});",
		"parent.postMessage({ ready: true }, '*');"
	].join('\n');
	var TARGETS = ['adjacentAlly', 'adjacentAllyOrSelf', 'self', 'allySide', 'foeSide', 'all'];
	var RANGES = ['min', 'ev0', 'ev84', 'ev252', 'max'];
	var STATS = ['atk', 'def', 'spa', 'spd', 'spe'];

	var frame = null;
	var started = null;
	var off = false;
	var nextId = 1;
	var waiting = {};
	var bundles = {};
	var queue = Promise.resolve();

	function fetchText(url) {
		return Promise.resolve($.ajax({ url: url, dataType: 'text', cache: true }));
	}

	function start() {
		if (started) return started;
		started = crypto.subtle.digest('SHA-256', new TextEncoder().encode(BOOT)).then(function (digest) {
			var hash = btoa(String.fromCharCode.apply(null, new Uint8Array(digest)));
			return new Promise(function (resolve, reject) {
				frame = document.createElement('iframe');
				frame.setAttribute('sandbox', 'allow-scripts');
				frame.setAttribute('aria-hidden', 'true');
				frame.style.display = 'none';
				frame.srcdoc = '<!DOCTYPE html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; ' +
					'script-src \'sha256-' + hash + '\' blob: \'unsafe-eval\'; worker-src blob:"><script>' + BOOT + '</script>';
				waiting.ready = resolve;
				setTimeout(function () { reject(new Error("The tooltip frame did not start.")); }, 10000);
				document.body.appendChild(frame);
			});
		});
		started.then(null, function () { off = true; });
		return started;
	}

	window.addEventListener('message', function (event) {
		if (!frame || event.source !== frame.contentWindow || !event.data) return;
		var callback = event.data.ready ? waiting.ready : waiting[event.data.id];
		if (!callback) return;
		delete waiting[event.data.ready ? 'ready' : event.data.id];
		callback(event.data.data);
	});

	function ask(message) {
		var task = queue.then(function () {
			return new Promise(function (resolve) {
				message.id = nextId++;
				waiting[message.id] = resolve;
				frame.contentWindow.postMessage(message, '*');
			});
		});
		queue = task.then(null, function () {});
		return task;
	}

	function layersOf(hash, layers) {
		if (layers[hash]) return Promise.resolve(layers);
		return fetchText(Dex.resourcePrefix + 'dexdata/' + hash + '.json').then(function (text) {
			layers[hash] = text;
			var data = JSON.parse(text);
			return Promise.all((data.parents || (data.parent ? [data.parent] : [])).map(function (parent) {
				return layersOf(parent, layers);
			}));
		}).then(function () {
			return layers;
		});
	}

	function hostOf(formatid, token) {
		if (!window.DexViews || !window.DexViews.request) return Promise.resolve(null);
		return window.DexViews.request('dexhost', formatid + ',' + token).then(null, function () { return null; });
	}

	function setup(view, host) {
		var key = host ? 'host/' + host.engine : view.mod;
		var id = host ? key + '/' + host.mod : key;
		if (!bundles[id]) {
			bundles[id] = start().then(function () {
				return fetchText(Dex.resourcePrefix + 'simbundle/index.json');
			}).then(function (text) {
				var name = JSON.parse(text)[key];
				if (!name) throw new Error("No sim bundle found for " + key + ".");
				return fetchText(Dex.resourcePrefix + 'simbundle/' + name);
			}).then(function (bundle) {
				return ask({ mod: id, bundle: bundle });
			});
		}
		var layers = {};
		return Promise.all([
			bundles[id], layersOf(host ? host.hash : view.hash, layers), host && fetchText(Dex.resourcePrefix + 'dexdata/' + host.mod + '.json')
		]).then(function (parts) {
			var message = host ? {
				setup: { hash: host.hash, engine: host.engine, mod: host.mod, layers: layers, scripts: JSON.parse(parts[2]) }
			} : { hash: view.hash, layers: layers };
			return ask({ mod: id, deadline: 20000, message: message }).then(function (result) {
				if (!result || result.failed || result.crashed || result.timeout || result.error) throw new Error("The dex could not be built.");
				return { id: id, message: message };
			});
		});
	}

	function hosted(formatid, token, message) {
		return hostOf(formatid, token).then(function (host) {
			if (!host) throw new Error("This dex has no code of its own.");
			return setup(null, host).then(function (worker) {
				if (message.validate) message.validate.dex = host.dex;
				return ask({ mod: worker.id, deadline: 20000, message: $.extend(message, worker.message) });
			});
		}).then(function (result) {
			if (!result || result.failed || result.crashed || result.timeout || result.error) throw new Error("This dex's code did not run.");
			return result;
		});
	}

	function known(dex, table, name) {
		return name && dex[table].get(name).exists ? dex[table].get(name).name : undefined;
	}

	function monOf(battle, pokemon, server) {
		var dex = battle.dex;
		var source = server || pokemon;
		return {
			ident: source.ident,
			species: source.speciesForme,
			level: source.level,
			gender: source.gender || '',
			hp: source.hp,
			maxhp: source.maxhp,
			status: source.status || undefined,
			types: pokemon ? pokemon.getTypeList(server || undefined) : dex.species.get(source.speciesForme).types,
			teraType: server ? server.teraType : undefined,
			terastallized: (server && server.terastallized) || (pokemon && pokemon.terastallized) || undefined,
			ability: known(dex, 'abilities', server ? server.ability || server.baseAbility : pokemon.ability || pokemon.baseAbility),
			item: server ? known(dex, 'items', server.item) : known(dex, 'items', pokemon.item),
			boosts: pokemon ? $.extend({}, pokemon.boosts) : {},
			volatiles: pokemon ? Object.keys(pokemon.volatiles) : [],
			stats: server ? server.stats : undefined,
			moves: server ? server.moves.map(toID) : pokemon.moveTrack.map(function (track) { return toID(track[0]); }),
			timesAttacked: pokemon ? pokemon.timesAttacked : undefined
		};
	}

	function queryOf(room) {
		var battle = room.battle;
		var request = room.request;
		var mine = battle.sides.filter(function (side) { return side.sideid === request.side.id; })[0];
		var team = battle.myPokemon.map(function (server, i) {
			return monOf(battle, i < mine.active.length ? mine.active[i] : null, server);
		});
		var field = { pseudoWeather: [] };
		if (battle.weather) field.weather = battle.weather;
		battle.pseudoWeather.forEach(function (entry) {
			var id = toID(entry[0]);
			if (id.slice(-7) === 'terrain') field.terrain = id;
			else field.pseudoWeather.push(id);
		});
		return {
			rqid: request.rqid,
			gameType: battle.gameType,
			field: field,
			sides: battle.sides.map(function (side) {
				return {
					conditions: Object.keys(side.sideConditions),
					fainted: side.faintCounter || 0,
					mine: side === mine,
					active: side === mine ? team.slice(0, side.active.length) : side.active.map(function (pokemon) {
						if (!pokemon || pokemon.fainted) return null;
						var mon = monOf(battle, pokemon, null);
						try {
							mon.speeds = getSpeedRange.call({ battle: battle }, pokemon);
						} catch (err) {}
						return mon;
					})
				};
			}),
			team: team
		};
	}

	function finite(value, min, max) {
		return typeof value === 'number' && isFinite(value) && value >= min && value <= max;
	}

	function checked(result, query, dex) {
		if (!result || result.rqid !== query.rqid || JSON.stringify(result).length > 65536) return null;
		var own = Object.create(null);
		var foes = Object.create(null);
		query.team.forEach(function (mon) { own[mon.ident] = mon; });
		query.sides.forEach(function (side) {
			if (side.mine) return;
			side.active.forEach(function (mon) { if (mon) foes[mon.ident] = mon; });
		});
		var clean = { rqid: result.rqid, moves: {}, stats: {}, speed: {} };
		var each = function (object, fn) {
			if (!object || typeof object !== 'object') return;
			for (var key in object) {
				if (Object.prototype.hasOwnProperty.call(object, key)) fn(key, object[key]);
			}
		};
		var targets = function (values, test) {
			var out = {};
			each(values, function (ident, value) {
				if (foes[ident] && test(value)) out[ident] = value;
			});
			return out;
		};
		each(result.moves, function (ident, moves) {
			if (!own[ident]) return;
			each(moves, function (moveid, values) {
				if (own[ident].moves.indexOf(moveid) < 0 || !values || typeof values.type !== 'string' || !dex.types.get(values.type).exists ||
					['Physical', 'Special', 'Status'].indexOf(values.category) < 0) return;
				var entry = clean.moves[ident] || (clean.moves[ident] = {});
				entry[moveid] = {
					type: dex.types.get(values.type).name,
					category: values.category,
					basePower: targets(values.basePower, function (value) { return finite(value, 0, 9999); }),
					effectiveness: targets(values.effectiveness, function (value) {
						return value === 0 || finite(value, 1 / 64, 64) && Math.log2(value) % 1 === 0;
					})
				};
				if (values.accuracy === true || finite(values.accuracy, 0, 100)) entry[moveid].accuracy = values.accuracy;
				if (finite(values.priority, -7, 7) && values.priority % 1 === 0) entry[moveid].priority = values.priority;
			});
		});
		each(result.stats, function (ident, stats) {
			if (!own[ident]) return;
			each(stats, function (stat, value) {
				if (STATS.indexOf(stat) >= 0 && finite(value, 1, 99999)) (clean.stats[ident] || (clean.stats[ident] = {}))[stat] = value;
			});
		});
		each(result.speed, function (ident, speeds) {
			if (!foes[ident]) return;
			var ok = RANGES.every(function (range) { return finite(speeds[range], 1, 99999); });
			if (ok) clean.speed[ident] = { min: speeds.min, ev0: speeds.ev0, ev84: speeds.ev84, ev252: speeds.ev252, max: speeds.max };
		});
		return clean;
	}

	function viewOf(battle) {
		return battle && battle.dex && battle.dex.dexView || null;
	}

	function send(room) {
		var battle = room.battle;
		var view = viewOf(battle);
		var state = battle.dexTooltips || (battle.dexTooltips = { timeouts: 0 });
		if (off || !view || !room.request || !room.request.side || !battle.myPokemon || state.off) return;
		if (state.rqid === room.request.rqid) return;
		var query;
		try {
			query = queryOf(room);
		} catch (err) {
			return;
		}
		state.rqid = query.rqid;
		state.result = null;
		if (!state.ready) {
			state.ready = hostOf(room.id.split('-')[1], room.id).then(function (host) {
				return setup(view, host);
			});
		}
		state.ready.then(function (worker) {
			var rules = Object.keys(battle.rules || {});
			return ask({ mod: worker.id, deadline: 1000, message: $.extend({ rules: rules, query: query }, worker.message) });
		}).then(function (result) {
			if (result && (result.timeout || result.crashed) && ++state.timeouts >= 3) state.off = true;
			if (state.rqid !== query.rqid) return;
			state.result = checked(result, query, battle.dex);
			if (state.result && room.request && room.request.rqid === query.rqid && room.battle === battle) room.updateControls();
		}, function () {
			state.off = true;
		});
	}

	function valuesOf(battle, ident, move) {
		var state = battle && battle.dexTooltips;
		var moves = state && state.result && state.result.moves[ident];
		return moves && move && Object.prototype.hasOwnProperty.call(moves, move.id) ? moves[move.id] : null;
	}

	function identOf(value) {
		return value.serverPokemon ? value.serverPokemon.ident : value.pokemon && value.pokemon.ident;
	}

	function only(map, target) {
		if (target) return map[target.ident];
		var keys = Object.keys(map);
		return keys.length === 1 ? map[keys[0]] : undefined;
	}

	var updateMoveControls = window.BattleRoom.prototype.updateMoveControls;
	window.BattleRoom.prototype.updateMoveControls = function () {
		send(this);
		return updateMoveControls.apply(this, arguments);
	};

	var Tooltips = window.BattleTooltips.prototype;
	var getSpeedRange = Tooltips.getSpeedRange;
	var getMoveType = Tooltips.getMoveType;
	var getMoveBasePower = Tooltips.getMoveBasePower;
	var getMoveAccuracy = Tooltips.getMoveAccuracy;
	var getMoveEffectiveness = Tooltips.getMoveEffectiveness;
	var calculateModifiedStats = Tooltips.calculateModifiedStats;
	var showMoveTooltip = Tooltips.showMoveTooltip;

	Tooltips.getMoveType = function (move, value, forMaxMove) {
		var values = !forMaxMove && valuesOf(this.battle, identOf(value), move);
		if (!values || !value.pokemon) return getMoveType.apply(this, arguments);
		value.reset();
		return [values.type, values.category];
	};
	Tooltips.getMoveBasePower = function (move, moveType, value, target) {
		var values = valuesOf(this.battle, identOf(value), move);
		var basePower = values ? only(values.basePower, target) : undefined;
		if (basePower === undefined) return getMoveBasePower.apply(this, arguments);
		value.reset(basePower);
		return value;
	};
	Tooltips.getMoveAccuracy = function (move, value, target) {
		var values = valuesOf(this.battle, identOf(value), move);
		if (!values || values.accuracy === undefined) return getMoveAccuracy.apply(this, arguments);
		value.reset(values.accuracy === true ? 0 : values.accuracy, true);
		return value;
	};
	Tooltips.getMoveEffectiveness = function (source, move, attackType, category, target) {
		var upstream = getMoveEffectiveness.apply(this, arguments);
		var values = valuesOf(this.battle, source && source.ident, move);
		var effectiveness = values && target ? values.effectiveness[target.ident] : undefined;
		if (upstream === null || effectiveness === undefined || TARGETS.indexOf(move.target) >= 0) return upstream;
		return effectiveness;
	};
	Tooltips.calculateModifiedStats = function (clientPokemon, serverPokemon, statStagesOnly) {
		var stats = calculateModifiedStats.apply(this, arguments);
		var state = this.battle && this.battle.dexTooltips;
		var computed = !statStagesOnly && serverPokemon && state && state.result && state.result.stats[serverPokemon.ident];
		return computed ? $.extend({}, stats, computed) : stats;
	};
	Tooltips.getSpeedRange = function (pokemon) {
		var state = this.battle && this.battle.dexTooltips;
		var speeds = pokemon && state && state.result && state.result.speed[pokemon.ident];
		return speeds ? $.extend({}, speeds) : getSpeedRange.apply(this, arguments);
	};
	Tooltips.showMoveTooltip = function (move, isZOrMax, pokemon, serverPokemon) {
		var values = !isZOrMax && valuesOf(this.battle, serverPokemon && serverPokemon.ident, move);
		if (!values || values.priority === undefined || values.priority === move.priority) return showMoveTooltip.apply(this, arguments);
		var args = Array.prototype.slice.call(arguments);
		args[0] = Object.create(move);
		args[0].priority = values.priority;
		return showMoveTooltip.apply(this, args);
	};

	window.DexTooltips = { checked: checked, queryOf: queryOf, start: start };
	window.DexWorker = {
		tables: function (summary) {
			return hosted(summary.formats[0].id, summary.hosted, { tables: true }).then(function (result) { return result.tables; });
		},
		validate: function (formatid, token, team) {
			return hosted(formatid, token, { validate: { team: team } }).then(function (result) { return result.problems; });
		}
	};
})(window.jQuery);
